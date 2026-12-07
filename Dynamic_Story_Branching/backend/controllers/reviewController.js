const mongoose = require("mongoose");
const Review = require("../models/Review");
const Story = require("../models/Story");
const User = require("../models/User");
const cache = require("../utils/cache");
const { stripMongoMeta } = require("../utils/leanHelper");

function buildStoryIdFilter(storyId) {
    const conds = [{ id: String(storyId) }];
    if (mongoose.isValidObjectId(storyId)) {
        conds.push({ _id: storyId });
    }
    return conds.length === 1 ? conds[0] : { $or: conds };
}

// 0. GET FEATURED REVIEWS - Lightweight cached top-3 5-star reviews for Landing Page
const getFeaturedReviews = async (req, res) => {
    try {
        const cacheKey = "reviews:featured";
        const cached = cache.get(cacheKey);
        if (cached) {
            res.set("Cache-Control", "public, max-age=30");
            return res.status(200).json(cached);
        }

        const candidates = await Review.find(
            { rating: 5 },
            "id storyId userId username userAvatar rating reviewText createdAt -_id"
        )
            .sort({ createdAt: -1 })
            .limit(12)
            .lean();

        const valid = candidates.filter((r) => (r.reviewText || "").trim().length > 3);
        valid.sort((a, b) => (b.reviewText || "").trim().length - (a.reviewText || "").trim().length);
        const top = valid.slice(0, 3);

        if (top.length === 0) {
            cache.set(cacheKey, [], 60000);
            res.set("Cache-Control", "public, max-age=30");
            return res.status(200).json([]);
        }

        const storyIds = [...new Set(top.map((r) => String(r.storyId)).filter(Boolean))];
        const userIds = [...new Set(top.map((r) => String(r.userId)).filter(Boolean))];

        const [stories, users] = await Promise.all([
            storyIds.length ? Story.find({ id: { $in: storyIds } }, "id title -_id").lean() : [],
            userIds.length ? User.find({ id: { $in: userIds } }, "id name avatar -_id").lean() : []
        ]);

        const storyMap = {};
        stories.forEach((s) => { if (s?.id) storyMap[String(s.id)] = s.title; });
        const userMap = {};
        users.forEach((u) => { if (u?.id) userMap[String(u.id)] = u; });

        const result = top.map((r) => {
            const u = userMap[String(r.userId)];
            return {
                id: r.id,
                storyId: r.storyId,
                storyTitle: storyMap[String(r.storyId)] || "",
                username: (u?.name || r.username || "Story Explorer").trim(),
                userAvatar: u?.avatar || r.userAvatar || "",
                reviewText: (r.reviewText || "").trim(),
                rating: 5
            };
        });

        cache.set(cacheKey, result, 60000);
        res.set("Cache-Control", "public, max-age=30");
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 1. GET REVIEWS - Fetch reviews for a story or all reviews for admin
const getReviews = async (req, res) => {
    try {
        const { storyId, rating, userId, countOnly } = req.query;

        // Fast user review count query for ProfilePage
        if (!storyId && userId && countOnly === "true") {
            const count = await Review.countDocuments({ userId: String(userId) });
            return res.status(200).json({ count });
        }

        // If no storyId is supplied, return filtered or all reviews (admin view)
        if (!storyId) {
            const filter = {};
            if (userId) filter.userId = String(userId);
            const limit = Math.max(0, Math.min(200, parseInt(req.query.limit, 10) || 0));

            const adminCacheKey = !userId && !limit ? "reviews:all" : null;
            if (adminCacheKey) {
                const cached = cache.get(adminCacheKey);
                if (cached) return res.status(200).json(cached);
            }

            let q = Review.find(filter, "-_id -__v").sort({ createdAt: -1 });
            if (limit > 0) q = q.limit(limit);
            const allReviews = stripMongoMeta(await q.lean());

            if (adminCacheKey) cache.set(adminCacheKey, allReviews, 20000);
            return res.status(200).json(allReviews);
        }

        const cacheKey = `reviews:story:${storyId}:${rating || "all"}`;
        const cached = cache.get(cacheKey);
        if (cached) {
            res.set("Cache-Control", "public, max-age=15");
            return res.status(200).json(cached);
        }

        // Fetch all reviews for this story AND only story.ratings (not nodes) in parallel
        const [allStoryReviews, story] = await Promise.all([
            Review.find({ storyId: String(storyId) }, "-_id -__v").sort({ createdAt: -1 }).lean(),
            Story.findOne(buildStoryIdFilter(storyId), "id ratings -_id").lean()
        ]);

        const existingRatings = (story && Array.isArray(story.ratings)) ? story.ratings : [];

        const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        let totalScore = 0;
        const reviewedUserIds = new Set();

        allStoryReviews.forEach(r => {
            const star = Math.max(1, Math.min(5, Math.round(r.rating)));
            breakdown[star] = (breakdown[star] || 0) + 1;
            totalScore += r.rating;
            if (r.userId) reviewedUserIds.add(String(r.userId));
        });

        // Add any story.ratings that don't have a full written review yet
        const additionalRatings = [];
        existingRatings.forEach(sr => {
            const uId = sr.userId ? String(sr.userId) : null;
            if (uId && reviewedUserIds.has(uId)) return;

            const rawVal = typeof sr === 'number' ? sr : (sr.score || sr.stars || 5);
            const score = Math.max(1, Math.min(5, Math.round(rawVal)));
            breakdown[score] = (breakdown[score] || 0) + 1;
            totalScore += score;
            if (uId) reviewedUserIds.add(uId);

            additionalRatings.push({
                id: `sr_${sr._id || Math.random().toString(36).substring(2, 7)}`,
                storyId: String(storyId),
                userId: uId || "reader",
                username: "Verified Reader",
                userAvatar: "",
                rating: score,
                reviewText: `Rated this story ${score} stars.`,
                createdAt: sr.createdAt || new Date(),
                isRatingOnly: true
            });
        });

        const total = allStoryReviews.length + additionalRatings.length;
        const average = total > 0 ? (totalScore / total).toFixed(1) : "0.0";

        const percentages = {
            1: total > 0 ? Math.round((breakdown[1] / total) * 100) : 0,
            2: total > 0 ? Math.round((breakdown[2] / total) * 100) : 0,
            3: total > 0 ? Math.round((breakdown[3] / total) * 100) : 0,
            4: total > 0 ? Math.round((breakdown[4] / total) * 100) : 0,
            5: total > 0 ? Math.round((breakdown[5] / total) * 100) : 0
        };

        // Filter in memory instead of executing a redundant second Review.find() query
        const targetRating = rating && !isNaN(rating) ? Number(rating) : null;
        const matchingWritten = targetRating
            ? allStoryReviews.filter(r => r.rating === targetRating)
            : allStoryReviews;
        const matchingAdditional = targetRating
            ? additionalRatings.filter(a => a.rating === targetRating)
            : additionalRatings;

        const filteredReviews = [...matchingWritten, ...matchingAdditional];

        // Lookup latest avatars and display names for review authors
        const userIds = [...new Set(filteredReviews.map(r => r.userId).filter(id => id && id !== "reader"))];
        const users = userIds.length
            ? await User.find({ id: { $in: userIds } }, 'id name avatar -_id').lean()
            : [];
        const userMap = {};
        users.forEach(u => {
            if (u && u.id) userMap[String(u.id)] = u;
        });

        const enrichedReviews = stripMongoMeta(filteredReviews).map(obj => {
            if (obj.userId && userMap[String(obj.userId)]) {
                const u = userMap[String(obj.userId)];
                if (u.avatar) obj.userAvatar = u.avatar;
                if (u.name) obj.username = u.name;
            }
            return obj;
        });

        const payload = {
            total,
            average,
            breakdown,
            percentages,
            reviews: enrichedReviews
        };

        cache.set(cacheKey, payload, 20000);
        res.set("Cache-Control", "public, max-age=15");
        res.status(200).json(payload);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 2. CREATE OR UPDATE REVIEW - Reader leaves a star review with feedback
const createOrUpdateReview = async (req, res) => {
    try {
        const { storyId, rating, reviewText } = req.body;

        if (!storyId) {
            return res.status(400).json({ error: "Story ID is required" });
        }
        const numericRating = Number(rating);
        if (!numericRating || numericRating < 1 || numericRating > 5) {
            return res.status(400).json({ error: "Rating must be an integer between 1 and 5" });
        }
        if (!reviewText || !reviewText.trim()) {
            return res.status(400).json({ error: "Review text is required" });
        }

        const userId = req.user ? String(req.user.id) : (req.body.userId || "anonymous");
        let username = req.user ? (req.user.name || req.user.username) : (req.body.username || "Reader");
        let userAvatar = req.body.userAvatar || (req.user && req.user.avatar) || "";

        if ((!userAvatar || userAvatar === "") && userId && userId !== "anonymous") {
            const userDoc = await User.findOne({ id: userId }, "name avatar -_id").lean();
            if (userDoc) {
                if (userDoc.avatar) userAvatar = userDoc.avatar;
                if (userDoc.name) username = userDoc.name;
            }
        }

        let review = await Review.findOne({ storyId: String(storyId), userId });

        if (review) {
            review.rating = numericRating;
            review.reviewText = reviewText.trim();
            review.username = username;
            review.userAvatar = userAvatar;
            review.updatedAt = new Date();
            await review.save();
        } else {
            const reviewId = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
            review = await Review.create({
                id: reviewId,
                storyId: String(storyId),
                userId,
                username,
                userAvatar,
                rating: numericRating,
                reviewText: reviewText.trim()
            });
        }

        // Keep Story.ratings[] in sync so library badges reflect the new rating
        const story = await Story.findOne(buildStoryIdFilter(storyId));
        if (story) {
            if (!Array.isArray(story.ratings)) story.ratings = [];
            const existingIdx = story.ratings.findIndex(r => r && String(r.userId) === String(userId));
            if (existingIdx !== -1) {
                story.ratings[existingIdx].score = numericRating;
                story.ratings[existingIdx].stars = numericRating;
            } else {
                story.ratings.push({
                    userId,
                    score: numericRating,
                    stars: numericRating,
                    createdAt: new Date()
                });
            }
            await story.save();
        }

        cache.invalidatePrefix("reviews:");
        cache.invalidatePrefix("stories:");

        res.status(200).json(review);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 3. DELETE REVIEW - Remove a review (author or admin)
const deleteReview = async (req, res) => {
    try {
        const id = req.params.id;
        const revOr = [{ id: String(id) }];
        if (mongoose.isValidObjectId(id)) revOr.push({ _id: id });
        let review = await Review.findOne({ $or: revOr });

        const currentUserId = req.user ? String(req.user.id) : null;
        const isAdmin = req.user && (String(req.user.role).toLowerCase() === "admin");

        if (!review) {
            const cleanId = id.replace(/^sr_/, '');
            const story = await Story.findOne({ "ratings._id": cleanId });
            if (story && (isAdmin || story.ratings.some(r => String(r._id) === cleanId && String(r.userId) === currentUserId))) {
                story.ratings = story.ratings.filter(r => String(r._id) !== cleanId);
                await story.save();
                cache.invalidatePrefix("reviews:");
                cache.invalidatePrefix("stories:");
                return res.status(200).json({ message: "Rating deleted successfully", deletedId: id });
            }
            return res.status(404).json({ error: "Review not found" });
        }

        if (!isAdmin && currentUserId !== String(review.userId)) {
            return res.status(403).json({ error: "You can only delete your own reviews" });
        }

        const storyId = review.storyId;
        const reviewerUserId = review.userId;

        await Review.findOneAndDelete({ $or: [{ id: review.id }, { _id: review._id }] });

        const story = await Story.findOne(buildStoryIdFilter(storyId));
        if (story && Array.isArray(story.ratings)) {
            story.ratings = story.ratings.filter(r => r && String(r.userId) !== String(reviewerUserId));
            await story.save();
        }

        cache.invalidatePrefix("reviews:");
        cache.invalidatePrefix("stories:");

        res.status(200).json({ message: "Review deleted successfully", deletedId: id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    getFeaturedReviews,
    getReviews,
    createOrUpdateReview,
    deleteReview
};
