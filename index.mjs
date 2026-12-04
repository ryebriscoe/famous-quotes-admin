import 'dotenv/config';
import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

//database connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 10,
    waitForConnections: true
});


//routes
app.get('/', (req, res) => {
    res.render('index')
});

// Display  form for input author info
app.get("/author/new", (req, res) => {
    res.render("newAuthor");
});

// List all authors
app.get("/authors", async function (req, res) {
    let sql = `SELECT *
               FROM q_authors
               ORDER BY lastName`;
    const [rows] = await pool.query(sql);
    res.render("authorList", { "authors": rows });
});

// Display the pre-filled form
app.get("/author/edit", async function (req, res) {
    let authorId = req.query.authorId;
    let sql = `SELECT *,
               DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
               DATE_FORMAT(dod, '%Y-%m-%d') dodISO
               FROM q_authors
               WHERE authorId = ?`;
    const [rows] = await pool.query(sql, [authorId]);
    res.render("editAuthor", { "authorInfo": rows });
});


// Add the new author to the database
app.post("/author/new", async function (req, res) {
    let fName = req.body.fName;
    let lName = req.body.lName;
    let birthDate = req.body.birthDate;
    let deathDate = req.body.deathDate || null;
    let sex = req.body.sex;
    let profession = req.body.profession;
    let country = req.body.country;
    let portrait = req.body.portrait;
    let biography = req.body.biography;

    let sql = `INSERT INTO q_authors
               (firstName, lastName, dob, dod, sex,
                profession, country, portrait, biography)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    let params = [fName, lName, birthDate, deathDate, sex,
        profession, country, portrait, biography];
    const [rows] = await pool.query(sql, params);
    res.render("newAuthor",
        { "message": "Author added!" });
});

// Save the changes
app.post("/author/edit", async function (req, res) {
    let sql = `UPDATE q_authors
               SET firstName = ?,
                   lastName = ?,
                   dob = ?,
                   dod = ?,
                   sex = ?,
                   profession = ?,
                   country = ?,
                   portrait = ?,
                   biography = ?
               WHERE authorId = ?`;
    let params = [req.body.fName, req.body.lName, req.body.dob,
    req.body.dod || null, req.body.sex,
    req.body.profession, req.body.country,
    req.body.portrait, req.body.biography,
    req.body.authorId];
    const [rows] = await pool.query(sql, params);
    res.redirect("/authors");
});





// Delete an author
app.get("/author/delete", async function (req, res) {
    let authorId = req.query.authorId;
    let sql = `DELETE FROM q_authors
               WHERE authorId = ?`;
    const [rows] = await pool.query(sql, [authorId]);
    res.redirect("/authors");
});

// Delete a quote
app.get("/quote/delete", async function (req, res) {
    let quoteId = req.query.quoteId;
    let sql = `DELETE FROM q_quotes
               WHERE quoteId = ?`;
    const [rows] = await pool.query(sql, [quoteId]);
    res.redirect("/quotes");
});


// list quotes
app.get("/quotes", async function (req, res) {
    let sql = `SELECT q.quoteId, q.quote, q.category, q.likes,
                      a.authorId, a.firstName, a.lastName
               FROM q_quotes q
               JOIN q_authors a ON q.authorId = a.authorId
               ORDER BY a.lastName, a.firstName, q.quoteId`;
    const [rows] = await pool.query(sql);

    // group the rows by author
    let groups = [];
    for (let r of rows) {
        let g = groups.find(g => g.authorId == r.authorId);
        if (!g) {
            g = { authorId: r.authorId, name: r.firstName + " " + r.lastName, quotes: [] };
            groups.push(g);
        }
        g.quotes.push(r);
    }

    res.render("quoteList", { "groups": groups });
});

// new quotes
app.get("/quote/new", async function (req, res) {
    let sql = `SELECT authorId, firstName, lastName FROM q_authors ORDER BY lastName`;
    const [authors] = await pool.query(sql);
    sql = `SELECT DISTINCT category FROM q_quotes ORDER BY category`;
    const [categories] = await pool.query(sql);
    res.render("newQuote", { authors: authors, categories: categories })
});


// Add the new quote to the database
app.post("/quote/new", async function (req, res) {
    let sql = `INSERT INTO q_quotes (quote, authorId, category, likes) VALUES (?, ?, ?, ?)`;
    let params = [req.body.quote, req.body.authorId, req.body.category, req.body.likes || 0];
    const [rows] = await pool.query(sql, params);
        res.redirect("/quotes");
});

// Display the pre-filled form to edit a quote
app.get("/quote/edit", async function (req, res) {
    let quoteId = req.query.quoteId;
    let sql = `SELECT * FROM q_quotes WHERE quoteId = ?`;
    const [quoteInfo] = await pool.query(sql, [quoteId]);

    sql = `SELECT authorId, firstName, lastName FROM q_authors ORDER BY lastName`;
    const [authors] = await pool.query(sql);

    sql = `SELECT DISTINCT category FROM q_quotes ORDER BY category`;
    const [categories] = await pool.query(sql);

    res.render("editQuote", {
        quoteInfo: quoteInfo,
        authors: authors,
        categories: categories
    });
});

// Save the changes to a quote
app.post("/quote/edit", async function (req, res) {
    let sql = `UPDATE q_quotes
               SET quote = ?,
                   authorId = ?,
                   category = ?,
                   likes = ?
               WHERE quoteId = ?`;
    let params = [req.body.quote, req.body.authorId, req.body.category,
                  req.body.likes || 0, req.body.quoteId];
    const [rows] = await pool.query(sql, params);
    res.redirect("/quotes");
});

//dbTest
app.get("/dbTest", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log("Express server running on port " + PORT);
});