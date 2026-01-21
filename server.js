const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

// ===== MIDDLEWARE =====
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve public folder
app.use(express.static(path.join(__dirname, "public")));

// ===== FILE PATHS =====
const USERS_FILE = path.join(__dirname, "users.json");
const DATA_FILE = path.join(__dirname, "data.json");

// ===== HELPER FUNCTIONS =====
function readJSON(file) {
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ===== AUTO DELETE DATA AFTER 5 DAYS =====
function cleanOldData() {
  let data = readJSON(DATA_FILE);
  const now = Date.now();
  data = data.filter(x => now - x.timestamp < 5 * 24 * 60 * 60 * 1000);
  writeJSON(DATA_FILE, data);
}

cleanOldData();

// ===== ROUTES =====

// LOGIN
app.post("/login", (req, res) => {
  const { id, password } = req.body;
  const users = readJSON(USERS_FILE);

  const user = users.find(
    u => u.id === id && u.password === password
  );

  if (!user) {
    return res.json({ success: false, message: "Invalid credentials" });
  }

  res.json({
    success: true,
    role: user.role,
    id: user.id
  });
});

// CREATE RETAILER
app.post("/createRetailer", (req, res) => {
  const users = readJSON(USERS_FILE);

  users.push({
    id: req.body.id,
    password: req.body.password,
    role: "retailer"
  });

  writeJSON(USERS_FILE, users);
  res.json({ success: true });
});

// ADD DATA
app.post("/addData", (req, res) => {
  const data = readJSON(DATA_FILE);

  data.push({
    retailer: req.body.retailer,
    name: req.body.name,
    mobile: req.body.mobile,
    aadhaar: req.body.aadhaar,
    status: "Pending",
    timestamp: Date.now()
  });

  writeJSON(DATA_FILE, data);
  res.json({ success: true });
});

// GET DATA
app.get("/data", (req, res) => {
  cleanOldData();
  res.json(readJSON(DATA_FILE));
});

// UPDATE STATUS
app.post("/status", (req, res) => {
  const data = readJSON(DATA_FILE);
  if (data[req.body.index]) {
    data[req.body.index].status = req.body.status;
    writeJSON(DATA_FILE, data);
  }
  res.json({ success: true });
});

// DELETE DATA
app.post("/delete", (req, res) => {
  const data = readJSON(DATA_FILE);
  data.splice(req.body.index, 1);
  writeJSON(DATA_FILE, data);
  res.json({ success: true });
});

// ===== START SERVER (IMPORTANT) =====
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});