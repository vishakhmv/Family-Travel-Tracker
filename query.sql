CREATE TABLE countries(
    id serial primary key,
    country_code varchar(2),
    country_name varchar(50)
)

CREATE TABLE users(
id SERIAL PRIMARY KEY,
name VARCHAR(15) UNIQUE NOT NULL,
color VARCHAR(15)
);

CREATE TABLE visited_countries(
id SERIAL PRIMARY KEY,
country_code CHAR(2) NOT NULL,
user_id INTEGER REFERENCES users(id)
);

ALTER TABLE visited_countries add UNIQUE(country_code,user_id);