const crypto = require('crypto');
const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema({
    bidId: {
        type: String,
        unique: true,
        default: () => crypto.randomUUID()
    },
    auctionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction', required: true },
    dealerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    bidAmount: { type: Number, required: true },
    previousBid: { type: Number, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Bid', bidSchema);
