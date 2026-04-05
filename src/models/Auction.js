const crypto = require('crypto');
const mongoose = require('mongoose');

const auctionSchema = new mongoose.Schema({
    auctionId: {
        type: String,
        unique: true,
        default: () => crypto.randomUUID()
    },
    // Public car id (UUID) — matches Car.carId, not Mongo _id
    carId: { type: String, required: true },
    startingPrice: { type: Number, required: true },
    currentHighestBid: { type: Number, default: 0 },
    highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: {
        type: String,
        enum: ['CREATED', 'STARTED', 'ENDED'],
        default: 'CREATED'
    }
}, { timestamps: true });

module.exports = mongoose.model('Auction', auctionSchema);