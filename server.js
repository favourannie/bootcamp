const express = require("express");
const mysql = require("mysql2");
const { v4: uuid } = require("uuid");
const PORT = 8080;

const database = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Funglo_1212.",
  database: "student_db",
});

database.connect((error) => {
  if (error) {
    console.log("Error connecting to database", error.message);
  } else {
    console.log("Database connected successfully");
  }
});

database.query(
  "CREATE TABLE IF NOT EXISTS students (student_id VARCHAR(255) PRIMARY KEY, full_name VARCHAR(255), stack VARCHAR(255), email VARCHAR(255))",
  (error) => {
    if (error) {
      console.log("Error creating table", error.message);
    } else {
      console.log("Table created succesfully or exists");
    }
  }
);

database.query(
  `CREATE TABLE IF NOT EXISTS scores (score_id VARCHAR(255) PRIMARY KEY, student_id VARCHAR(255), FOREIGN KEY(student_id) REFERENCES students(student_id) ON DELETE CASCADE
, punctuality_score INT, assignment_score INT , total_score INT AS (punctuality_score + assignment_score) STORED)`,
  (error) => {
    if (error) {
      console.log("Error creating table", error.message);
    } else {
      console.log("Table created succesfully or exists");
    }
  }
);

const app = express();
app.use(express.json());

app.post("/students", (req, res) => {
  const { full_name, stack, email, punctuality_score, assignment_score } =
    req.body;

  const student_id = uuid();
  const score_id = uuid();
  const total_score = punctuality_score + assignment_score;

  database.query(
    `INSERT INTO students (student_id, full_name, stack, email) VALUES (?, ?, ?, ?)`,
    [student_id, full_name, stack, email],
    (err) => {
      if (err) {
        res
          .status(500)
          .json({ message: "Error inserting student", error: err.message });
      }

      database.query(
        `INSERT INTO scores (score_id, student_id, punctuality_score, assignment_score) VALUES (?, ?, ?, ?)`,
        [
          score_id,
          student_id,
          punctuality_score,
          assignment_score,
          total_score,
        ],
        (err) => {
          if (err) {
            res
              .status(500)
              .json({ message: "Error inserting score", error: err.message });
          } else {
            res.status(201).json({
              message: "Student and score added successfully",
              student_id,
              score_id,
            });
          }
        }
      );
    }
  );
});

// Null, no score
app.get("/students", (req, res) => {
  database.query(
    `SELECT student.student_id, student.full_name, student.stack, student.email,
       score.score_id, score.punctuality_score, score.assignment_score, score.total_score
FROM students student
LEFT JOIN scores score ON student.student_id = score.student_id`,
    (error, results) => {
      if (error) {
        res.status(500).json({
          message: "Error fetching students",
          error: error.message,
        });
      } else {
        res.status(200).json({
          message: "Students fetched successfully",
          data: results,
        });
      }
    }
  );
});

// Null, no student

app.get("/student", (req, res) => {
  database.query(
    `SELECT score.score_id, score.punctuality_score, score.assignment_score, score.total_score, student.student_id, student.full_name, student.stack, student.email FROM scores score RIGHT JOIN students student ON student.student_id = score.student_id`,
    (error, results) => {
      if (error) {
        res.status(500).json({
          message: "Error fetching students",
          error: error.message,
        });
      } else {
        res.status(200).json({
          message: "Students fetched successfully",
          data: results,
        });
      }
    }
  );
});

app.patch('/students/:id', (req, res) => {
  const id = req.params.id;           
  const { full_name, email, punctuality_score, assignment_score, stack } = req.body;        
  database.query(
    `UPDATE students SET full_name = ?, email = ?, stack = ? WHERE student_id = ?`,
    [full_name, email, stack, id],
    (error, result) => {
      if (error) {
        return res.status(500).json({
          message: 'Error updating student',
          error: error.message
        });
      } else if (result.affectedRows === 0) {
        return res.status(404).json({
          message: `Student with ID: ${id} not found`
        });
      } else { res.status(200).json({
        message: 'Student updated successfully',
        affectedRows: result.affectedRows
      });
    }
  }
  );
});

app.delete("/students/:student_id", (req, res) => {
  const id = req.params.student_id;

  database.query(`DELETE FROM scores WHERE student_id = ?`, [id], (error) => {
    if (error) {
      res.status(500).json({
        message: "Error deleting scores",
        error: error.message,
      });
    } else {
      database.query(
        `DELETE FROM students WHERE student_id = ?`,
        [id],
        (error) => {
          if (error) {
            res.status(500).json({
              message: "Error deleting student",
              error: error.message,
            });
          } else {
            res.status(200).json({
              message: "Student and scores deleted successfully",
            });
          }
        }
      );
    }
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on Port: ${PORT}`);
});
