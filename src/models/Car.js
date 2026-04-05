const crypto = require('crypto');
const mongoose = require('mongoose');

const carSchema = new mongoose.Schema({
    carId: {
        type: String,
        unique: true,
        default: () => crypto.randomUUID()
    },
    make: { type: String, required: true },
    model: { type: String, required: true },
    year: { type: Number, required: true },
    mileage: { type: Number },
    description: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Car', carSchema);