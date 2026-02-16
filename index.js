import express from "express";
import bodyParser from "body-parser";
import pg from "pg";

const app = express();
const port = 3000;

const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "world",
  password: "87654321",
  port: 5432,
});
db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let currentUserId;

// let users = [
//   { id: 1, name: "Angela", color: "teal" },
//   { id: 2, name: "Jack", color: "powderblue" },
// ];
let users = [];

async function generateArray() {
  users = [];
  let result = await db.query("select * from users");
  for (let i = 0; i < result.rows.length; i++) {
    users.push(result.rows[i]);
  }
}

async function checkVisisted(user_id) {
  const result = await db.query(
    "SELECT country_code FROM visited_countries where user_id=$1",
    [user_id],
  );
  let countries = [];
  result.rows.forEach((country) => {
    countries.push(country.country_code);
  });
  return countries;
}
app.get("/", async (req, res) => {
  await generateArray();
  let result = await db.query(
    "SELECT id,color FROM users ORDER BY id ASC LIMIT 1",
  );
  if (result.rows.length > 0) {
    currentUserId = result.rows[0].id;
    let color = result.rows[0].color;
    let countries = await checkVisisted(currentUserId);
    res.render("index.ejs", {
      countries: countries,
      total: countries.length,
      users: users,
      color: color,
    });
  } else {
    res.render("index.ejs", {
      countries: [],
      total: 0,
      users: [],
      color: "teal",
      error: "Database is empty",
    });
  }
});
app.post("/add", async (req, res) => {
  const input = req.body["country"];

  const result = await db.query(
    "SELECT country_code FROM countries WHERE LOWER(country_name) LIKE $1 || '%';",
    [input.toLowerCase()],
  );
  if (result.rows.length === 0) {
    let countries = await checkVisisted(currentUserId);
    let color = (
      await db.query("select color from users where id=$1", [currentUserId])
    ).rows[0].color;
    return res.render("index.ejs", {
      countries: countries,
      total: countries.length,
      users: users,
      color: color,
      error: "Country not exist. Try again",
    });
  }

  let data = result.rows[0];
  let countryCode = data.country_code;

  try {
    await db.query(
      "INSERT INTO visited_countries (country_code,user_id) VALUES ($1,$2)",
      [countryCode, currentUserId],
    );
        let countries = await checkVisisted(currentUserId);
    let color = (
      await db.query("select color from users where id=$1", [currentUserId])
    ).rows[0].color;
    return res.render("index.ejs", {
      countries: countries,
      total: countries.length,
      users: users,
      color: color,
    });
  } catch (err) {
    let countries = await checkVisisted(currentUserId);
    let color = (
      await db.query("select color from users where id=$1", [currentUserId])
    ).rows[0].color;
    res.render("index.ejs", {
      countries: countries,
      total: countries.length,
      users: users,
      color: color,
      error: "Country already added before",
    });
  }
});
app.post("/user", async (req, res) => {
  if (req.body.add === "new") {
    return res.render("new.ejs");
  } else {
    if (users.length > 0) {
      currentUserId = Number(req.body.user);
      let curr_user = users.find((element) => {
        return element.id === currentUserId;
      });
      const countries = await checkVisisted(currentUserId);
      return res.render("index.ejs", {
        countries: countries,
        total: countries.length,
        users: users,
        color: curr_user.color,
      });
    } else {
      res.render("index.ejs", {
        countries: [],
        total: 0,
        users: [],
        color: "teal",
        error: "Database is empty",
      });
    }
  }
});

app.post("/new", async (req, res) => {
  //Hint: The RETURNING keyword can return the data that was inserted.
  //https://www.postgresql.org/docs/current/dml-returning.html
  let name = req.body.name;
  let color = req.body.color;
  let result = await db.query(
    "insert into users (name,color) values($1,$2) RETURNING id",
    [name, color],
  );
  currentUserId = result.rows[0].id;
  await generateArray();
  const countries = await checkVisisted(currentUserId);
  res.render("index.ejs", {
    countries: countries,
    total: countries.length,
    users: users,
    color: color,
  });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
