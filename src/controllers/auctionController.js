const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const Car = require('../models/Car');

function auctionWithStatus(auctionDoc) {
  const o = auctionDoc.toObject();
  return { ...o, auctionStatus: o.status };
}

/** If auction was STARTED and endTime has passed, set status to ENDED and save. */
async function endAuctionIfPastEndTime(auction) {
  if (!auction || auction.status !== 'STARTED') {
    return auction;
  }
  const now = new Date();
  if (now >= new Date(auction.endTime)) {
    auction.status = 'ENDED';
    await auction.save();
  }
  return auction;
}

const createAuction = async (req, res) => {
  try {
    const { carId, startingPrice, startTime, endTime } = req.body || {};
    if (!carId || startingPrice == null || !startTime || !endTime) {
      return res.status(400).json({
        message: 'carId, startingPrice, startTime, and endTime are required',
      });
    }

    const car = await Car.findOne({ carId });
    if (!car) {
      return res.status(400).json({ message: 'Car not found for given carId' });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    if (Number.isNaN(+start) || Number.isNaN(+end) || end <= start) {
      return res.status(400).json({ message: 'Invalid startTime/endTime; endTime must be after startTime' });
    }

    const auction = await Auction.create({
      carId,
      startingPrice: Number(startingPrice),
      startTime: start,
      endTime: end,
    });

    res.status(201).json(auctionWithStatus(auction));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const startAuction = async (req, res) => {
  try {
    const { auctionId } = req.params;

    // 1. Check if auction exists
    const auction = await Auction.findById(auctionId);
    if (!auction) {
      return res.status(404).json({ message: "Auction not found" });
    }

    // 2. Validate status
    if (auction.status === "STARTED") {
      return res.status(400).json({ message: "Auction already started" });
    }

    if (auction.status === "ENDED") {
      return res.status(400).json({ message: "Auction already ended" });
    }

    const now = new Date();
    if (now >= new Date(auction.endTime)) {
      return res.status(400).json({
        message: 'Auction end time has already passed; cannot start',
      });
    }

    if (now < auction.startTime) {
      return res.status(400).json({ message: 'Auction start time not reached' });
    }

    auction.status = 'STARTED';
    await auction.save();

    res.status(200).json({
      message: 'Auction started successfully',
      auction: auctionWithStatus(auction),
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getWinnerBid = async (req, res) => {
  try {
    const { auctionId } = req.params;

    const auction = await Auction.findById(auctionId);
    if (!auction) {
      return res.status(404).json({ message: 'Auction not found' });
    }
    await endAuctionIfPastEndTime(auction);

    const highestBid = await Bid.findOne({ auctionId })
      .sort({ bidAmount: -1 })
      .populate('dealerId', 'name email dealerId');

    // 2. Handle no bids case
    if (!highestBid) {
      return res.status(200).json({
        message: "No bids placed for this auction yet",
        winner: null
      });
    }

    res.status(200).json({
      message: "Winner fetched successfully",
      winner: highestBid
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAuctions = async (req, res) => {
    try {
        const auctions = await Auction.find();
        await Promise.all(auctions.map((a) => endAuctionIfPastEndTime(a)));
        res.status(200).json(auctions);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

const getAuctionById = async (req, res) => {
    try {
        const auction = await Auction.findById(req.params.id);
        if (!auction) {
            return res.status(404).json({ message: 'Auction not found' });
        }
        await endAuctionIfPastEndTime(auction);
        res.status(200).json(auction);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

const updateAuction = async (req, res) => {
    try {
        const auction = await Auction.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!auction) {
            return res.status(404).json({ message: 'Auction not found' });
        }   
        res.status(200).json(auction);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

const deleteAuction = async (req, res) => {
    try {
        const auction = await Auction.findByIdAndDelete(req.params.id);
        if (!auction) {
            return res.status(404).json({ message: 'Auction not found' });
        }
        res.status(200).json({ message: 'Auction deleted' });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

const placeBid = async (req, res) => {
  try {
    const { auctionId, bidAmount } = req.body;
    const dealerId = req.user.id; // from auth middleware

    // 1. Validate input
    if (!auctionId || !bidAmount) {
      return res.status(400).json({ message: "auctionId and bidAmount are required" });
    }

    const auction = await Auction.findById(auctionId);
    if (!auction) {
      return res.status(404).json({ message: 'Auction not found' });
    }

    await endAuctionIfPastEndTime(auction);

    if (auction.status !== 'STARTED') {
      const message =
        auction.status === 'ENDED'
          ? 'Auction has ended'
          : 'Auction is not active';
      return res.status(400).json({ message });
    }

    const now = new Date();
    if (now < auction.startTime || now >= new Date(auction.endTime)) {
      return res.status(400).json({ message: 'Auction is not within active time window' });
    }

    // 5. Get current highest bid
    const highestBid = await Bid.findOne({ auctionId })
      .sort({ bidAmount: -1 });

    const currentHighest = highestBid
      ? highestBid.bidAmount
      : auction.startingPrice;

    // 6. Validate bid amount
    if (bidAmount <= currentHighest) {
      return res.status(400).json({
        message: `Bid must be greater than ${currentHighest}`
      });
    }

    // 7. Create bid
    const bid = await Bid.create({
      auctionId,
      dealerId,
      bidAmount,
      previousBid: currentHighest
    });

    // 8. Update auction (optimization)
    auction.currentHighestBid = bidAmount;
    auction.highestBidder = dealerId;
    await auction.save();

    res.status(201).json({
      message: "Bid placed successfully",
      bid
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { 
    createAuction,
    getAuctions,
    getAuctionById,
    updateAuction, 
    deleteAuction, 
    startAuction,
    getWinnerBid,
    placeBid
};