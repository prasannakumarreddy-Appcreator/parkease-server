const express = require('express');
const fs = require('fs');

const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3000;

const DB_FILE = 'database.json';

/* ---------------- DATABASE ---------------- */

function loadDB() {
    if (!fs.existsSync(DB_FILE)) return {};
    return JSON.parse(fs.readFileSync(DB_FILE));
}

function saveDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

/* =====================================================
   SCAN ENDPOINT  (GUARD SCANS QR HERE)
   FIRST SCAN  -> ENTRY
   SECOND SCAN -> EXIT
===================================================== */

app.get('/scan/:id', (req, res) => {

    const id = req.params.id;
    let db = loadDB();

    // ---------- FIRST SCAN (ENTRY) ----------
    if (!db[id]) {

        db[id] = {
            status: "ACTIVE",
            entry: new Date().toLocaleString(),
            exit: null
        };

        saveDB(db);

        return res.send(`
        <html>
        <body style="font-family:Arial;text-align:center;margin-top:80px">
            <h1 style="color:green;">ENTRY SUCCESS</h1>
            <h2>Ticket ${id}</h2>
            <h3>Vehicle allowed to enter</h3>
            <p>Exit scan pending</p>
        </body>
        </html>
        `);
    }

    // ---------- SECOND SCAN (EXIT) ----------
    if (db[id].status === "ACTIVE") {

        db[id].status = "CLOSED";
        db[id].exit = new Date().toLocaleString();

        saveDB(db);

        return res.send(`
        <html>
        <body style="font-family:Arial;text-align:center;margin-top:80px">
            <h1 style="color:red;">EXIT SUCCESS</h1>
            <h2>Ticket ${id}</h2>
            <h3>Vehicle exited</h3>
        </body>
        </html>
        `);
    }

    // ---------- ALREADY CLOSED ----------
    return res.send(`
    <html>
    <body style="font-family:Arial;text-align:center;margin-top:80px">
        <h1>TICKET ALREADY CLOSED</h1>
        <h2>${id}</h2>
    </body>
    </html>
    `);
});

/* =====================================================
   STATUS ENDPOINT (ANDROID APP WATCHES THIS)
===================================================== */

app.get('/status/:id', (req, res) => {

    const id = req.params.id;
    let db = loadDB();

    // never scanned yet
    if (!db[id]) {
        return res.json({
            status: "WAITING",
            entry: null,
            exit: null
        });
    }

    // scanned entry only
    if (db[id].status === "ACTIVE") {
        return res.json({
            status: "ACTIVE",
            entry: db[id].entry,
            exit: null
        });
    }

    // scanned exit
    if (db[id].status === "CLOSED") {
        return res.json({
            status: "CLOSED",
            entry: db[id].entry,
            exit: db[id].exit
        });
    }
});

/* =====================================================
   QR PAGE (ANY CAMERA APP OPENS THIS)
===================================================== */

app.get('/ticket/:id', (req, res) => {
    const id = req.params.id;
    res.redirect(`/scan/${id}`);
});

/* ===================================================== */

app.listen(PORT, () => {
    console.log("Parking Server Running on port " + PORT);
});