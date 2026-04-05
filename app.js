const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const config = require("./config");
const authRoutes = require("./src/routes/authRoutes");
const carRoutes = require("./src/routes/carRoutes");
const auctionRoutes = require("./src/routes/auctionRoutes");


const app = express();

app.use(express.json());

app.use("/api/v1/", authRoutes);
app.use('/api/v1/car', carRoutes);
app.use('/api/v1/auction', auctionRoutes);

mongoose
  .connect(config.mongodbUri)
  .then(() => {
    app.listen(config.port, () => {
      console.log(`Server listening on http://localhost:${config.port}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  });