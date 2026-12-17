require("dotenv").config();
require("./models/Pod");
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { protect } = require("./middleware/authMiddleware");
const employeeRoutes = require("./routes/employeeRoutes");
const podRoutes = require("./routes/podRoutes");
const brandRoutes = require("./routes/brandRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const workingRuleRoutes = require("./routes/workingRuleRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const holidayRoutes = require("./routes/holidayRoutes");
const rosterRoutes = require("./routes/rosterRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const processRoutes = require("./routes/processRoutes");


const app = express();

app.use(cors());
app.use(express.json());

const authRoutes = require("./routes/authRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/pods", podRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/working-rules", workingRuleRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/holidays", holidayRoutes);
app.use("/api/rosters", rosterRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/processes", processRoutes);


// Test route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "DataStraw Workforce API is running"
  });
});

app.get("/api/auth/me", protect, (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is healthy"
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();