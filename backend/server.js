const express = require('express');
const cors = require('cors');
const path = require('path');
const medicineRoutes = require('./routes/medicines');
const { initMockData } = require('./init-data');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

initMockData();

app.use('/api/medicines', medicineRoutes);

app.listen(PORT, () => {
  console.log(`后端服务器运行在 http://localhost:${PORT}`);
});
