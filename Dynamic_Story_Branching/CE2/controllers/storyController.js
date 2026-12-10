const mongoose = require("mongoose");
const Story = require("../models/Story");
const cache = require("../utils/cache");
const { stripMongoMeta } = require("../utils/leanHelper");

function buildStoryIdFilter(id) {
    const conds = [{ id: String(id) }];
    if (mongoose.isValidObjectId(id)) {
        conds.push({ _id: id });
    }
    return conds.length === 1 ? conds[0] : { $or: conds };
}

// 1. GET ALL STORIES - Fetch all stories (with optional filters, summary projection, pagination, and TTL cache)
const getAllStories = async (req, res) => {
    try {
        const query = {};
        if (req.query.status) query.status = req.query.status;
        if (req.query.id) query.id = String(req.query.id);
        if (req.query.genre && req.query.genre !== "All" && req.query.genre !== "All Genres") {
            query.genre = { $regex: new RegExp(req.query.genre.trim(), "i") };
        }
        if (req.query.search) {
            query.$or = [
                { title: { $regex: new RegExp(req.query.search.trim(), "i") } },
                { author: { $regex: new RegExp(req.query.search.trim(), "i") } },
                { description: { $regex: new RegExp(req.query.search.trim(), "i") } }
            ];
        }

        const isSummary = req.query.summary === "true";
        const isMinimalFields = req.query.fields === "id,title";
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.max(0, Math.min(100, parseInt(req.query.limit, 10) || 0));
        const isPaginated = req.query.paginated === "true" && limit > 0;

        const cacheKey = `stories:list:${JSON.stringify({
            status: req.query.status || "",
            id: req.query.id || "",
            genre: req.query.genre || "",
            search: req.query.search || "",
            summary: isSummary,
            fields: req.query.fields || "",
            page: isPaginated ? page : 0,
            limit: isPaginated ? limit : 0
        })}`;

        const cached = cache.get(cacheKey);
        if (cached) {
            return res.status(200).json(cached);
        }

        let resultPayload;

        if (isMinimalFields) {
            const rows = await Story.find(query, "id title status -_id").sort({ createdAt: -1 }).lean();
            resultPayload = stripMongoMeta(rows);
        } else if (isSummary) {
            const pipeline = [
                { $match: query },
                { $sort: { createdAt: -1 } },
                ...(isPaginated ? [{ $skip: (page - 1) * limit }, { $limit: limit }] : []),
                {
                    $project: {
                        _id: 0,
                        id: 1,
                        title: 1,
                        author: 1,
                        genre: 1,
                        status: 1,
                        description: 1,
                        imageURL: 1,
                        coverImage: 1,
                        startNodeId: 1,
                        ratings: 1,
                        views: 1,
                        createdAt: 1,
                        updatedAt: 1,
                        sceneCount: { $size: { $ifNull: ["$nodes", []] } },
                        nodes: {
                            $map: {
                                input: {
                                    $filter: {
                                        input: { $ifNull: ["$nodes", []] },
                                        as: "n",
                                        cond: { $eq: ["$$n.isEnding", true] }
                                    }
                                },
                                as: "endNode",
                                in: {
                                    id: "$$endNode.id",
                                    title: "$$endNode.title",
                                    isEnding: "$$endNode.isEnding",
                                    endingType: "$$endNode.endingType",
                                    endingTeaser: "$$endNode.endingTeaser",
                                    text: { $substrCP: [{ $ifNull: ["$$endNode.text", ""] }, 0, 180] }
                                }
                            }
                        }
                    }
                }
            ];

            const [rows, total] = isPaginated
                ? await Promise.all([Story.aggregate(pipeline), Story.countDocuments(query)])
                : [await Story.aggregate(pipeline), 0];

            resultPayload = isPaginated
                ? { stories: rows, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) }
                : rows;
        } else {
            let dbQuery = Story.find(query, "-_id -__v").sort({ createdAt: -1 });
            if (isPaginated) {
                dbQuery = dbQuery.skip((page - 1) * limit).limit(limit);
                const [rows, total] = await Promise.all([dbQuery.lean(), Story.countDocuments(query)]);
                resultPayload = {
                    stories: stripMongoMeta(rows),
                    total,
                    page,
                    totalPages: Math.max(1, Math.ceil(total / limit))
                };
            } else {
                const rows = await dbQuery.lean();
                resultPayload = stripMongoMeta(rows);
            }
        }

        cache.set(cacheKey, resultPayload, 45000);
        res.status(200).json(resultPayload);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 2. GET SINGLE STORY - Fetch single story by its ID
const getStoryById = async (req, res) => {
    try {
        const id = req.params.id;
        const cacheKey = `stories:detail:${id}`;
        const cached = cache.get(cacheKey);
        if (cached) {
            return res.status(200).json(cached);
        }

        const data = await Story.findOne(buildStoryIdFilter(id), "-_id -__v").lean();

        if (!data) {
            return res.status(404).json({ error: "Story not found" });
        }
        const cleaned = stripMongoMeta(data);
        cache.set(cacheKey, cleaned, 45000);
        res.status(200).json(cleaned);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 3. CREATE STORY - Store new branching story in MongoDB
const createStory = async (req, res) => {
    try {
        const storyData = { ...req.body };
        if (!storyData.id) {
            storyData.id = `story_${Date.now()}`;
        }
        // Normalize nodes array if sent as an object
        if (storyData.nodes && !Array.isArray(storyData.nodes) && typeof storyData.nodes === "object") {
            storyData.nodes = Object.values(storyData.nodes);
        }

        const data = await Story.create(storyData);
        cache.invalidatePrefix("stories:");
        cache.invalidatePrefix("reviews:featured");
        res.status(201).json(data);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

// 4. UPDATE STORY (PATCH) - Update specific fields of a story
const updateStory = async (req, res) => {
    try {
        const id = req.params.id;
        const updateData = { ...req.body };

        if (updateData.nodes && !Array.isArray(updateData.nodes) && typeof updateData.nodes === "object") {
            updateData.nodes = Object.values(updateData.nodes);
        }

        const data = await Story.findOneAndUpdate(
            { id: String(id) },
            { $set: updateData },
            { returnDocument: "after" }
        );

        if (!data) {
            return res.status(404).json({ error: "Story not found" });
        }
        cache.invalidatePrefix("stories:");
        cache.invalidatePrefix("reviews:featured");
        res.status(200).json(data);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

// 5. REPLACE STORY (PUT) - Fully replace story data
const replaceStory = async (req, res) => {
    try {
        const id = req.params.id;
        const replaceData = { ...req.body };

        if (replaceData.nodes && !Array.isArray(replaceData.nodes) && typeof replaceData.nodes === "object") {
            replaceData.nodes = Object.values(replaceData.nodes);
        }

        const data = await Story.findOneAndReplace(
            { id: String(id) },
            replaceData,
            { returnDocument: "after", upsert: true }
        );
        cache.invalidatePrefix("stories:");
        cache.invalidatePrefix("reviews:featured");
        res.status(200).json(data);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

// 6. DELETE STORY - Remove story by ID
const deleteStory = async (req, res) => {
    try {
        const id = req.params.id;
        const data = await Story.findOneAndDelete({ id: String(id) });

        if (!data) {
            return res.status(404).json({ error: "Story not found" });
        }
        cache.invalidatePrefix("stories:");
        cache.invalidatePrefix("reviews:");
        cache.invalidatePrefix("comments:");
        res.status(200).json({ message: "Story deleted successfully", deletedId: id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 7. INCREMENT VIEWS - Track unique story read counts per user
const incrementStoryViews = async (req, res) => {
    try {
        const id = req.params.id;
        let viewerId = null;
        if (req.user && req.user.id) {
            viewerId = `user_${req.user.id}`;
        } else if (req.body && req.body.userId) {
            viewerId = `user_${req.body.userId}`;
        } else {
            const ip = req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || req.ip || "127.0.0.1";
            viewerId = `ip_${ip}`;
        }

        const updated = await Story.findOneAndUpdate(
            {
                ...buildStoryIdFilter(id),
                viewedBy: { $ne: viewerId }
            },
            {
                $addToSet: { viewedBy: viewerId },
                $inc: { views: 1 }
            },
            { new: true, projection: "id views -_id" }
        ).lean();

        if (updated) {
            cache.invalidatePrefix("stories:");
            return res.status(200).json({ id: updated.id, views: updated.views || 1, isNewView: true });
        }

        const existing = await Story.findOne(buildStoryIdFilter(id), "id views -_id").lean();
        if (!existing) {
            return res.status(404).json({ error: "Story not found" });
        }

        return res.status(200).json({ id: existing.id, views: existing.views || 0, isNewView: false });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    getAllStories,
    getStoryById,
    createStory,
    updateStory,
    replaceStory,
    deleteStory,
    incrementStoryViews
};
