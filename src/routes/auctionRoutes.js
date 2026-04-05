const express = require('express');
const router = express.Router();
const { createAuction, startAuction, getWinnerBid, placeBid } = require('../controllers/auctionController');
const { issueAuctionToken } = require('../controllers/authController');
const auth = require('../middleware/authMiddleware');

router.post('/createAuction', auth, createAuction);
router.post('/token', issueAuctionToken);
router.post('/placeBids', auth, placeBid);
router.patch('/startAuction/:auctionId', auth, startAuction);
router.get('/:auctionId/winner-bid', auth, getWinnerBid);


module.exports = router;