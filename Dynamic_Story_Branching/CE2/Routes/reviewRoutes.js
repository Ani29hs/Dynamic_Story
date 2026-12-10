const express = require("express");
const {
    getReviews,
    getFeaturedReviews,
    createOrUpdateReview,
    deleteReview
} = require("../controllers/reviewController");
const { optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/featured", getFeaturedReviews);             // Public: lightweight cached 5-star landing testimonials
router.get("/", getReviews);                            // Public: read reviews (filtered by storyId or all)
router.post("/", optionalAuth, createOrUpdateReview);   // Auth / Body: create or update review
router.delete("/:id", optionalAuth, deleteReview);      // Auth (author/admin): delete review

module.exports = router;
