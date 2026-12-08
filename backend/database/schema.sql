CREATE DATABASE IF NOT EXISTS diu_shomonnoy CHARACTER SET utf8mb4;
USE diu_shomonnoy;

-- ===================== USERS & ADMINS =====================
CREATE TABLE IF NOT EXISTS users (
  student_id    VARCHAR(20)  PRIMARY KEY,
  Name          VARCHAR(100) NOT NULL,
  Email         VARCHAR(150) NOT NULL UNIQUE,
  Department    VARCHAR(120) NOT NULL,
  Phone_number  VARCHAR(20)  DEFAULT '',
  UserName      VARCHAR(50)  NOT NULL UNIQUE,
  Password_hash VARCHAR(255) NOT NULL,
  Profile_Pic   VARCHAR(255) DEFAULT '',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
  admin_id      INT AUTO_INCREMENT PRIMARY KEY,
  Name          VARCHAR(100) NOT NULL,
  Email         VARCHAR(150) NOT NULL UNIQUE,
  Department    VARCHAR(120) DEFAULT '',
  Phone_number  VARCHAR(20)  DEFAULT '',
  UserName      VARCHAR(50)  NOT NULL UNIQUE,
  Password_hash VARCHAR(255) NOT NULL,
  Profile_Pic   VARCHAR(255) DEFAULT '',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===================== ACADEMIC RESOURCES =====================
CREATE TABLE IF NOT EXISTS notes (
  Note_id          INT AUTO_INCREMENT PRIMARY KEY,
  Title            VARCHAR(200) NOT NULL,
  Course_Code      VARCHAR(50)  DEFAULT '',
  Course_Name      VARCHAR(150) DEFAULT '',
  Course           VARCHAR(100) NOT NULL,
  Semester         VARCHAR(20)  NOT NULL,
  Year             VARCHAR(4)   NOT NULL,
  Description      TEXT,
  File_Path        VARCHAR(255) NOT NULL,
  Num_of_downloads INT DEFAULT 0,
  Uploaded_by      VARCHAR(20) NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (Uploaded_by) REFERENCES users(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS question_bank (
  QuestionBankId   INT AUTO_INCREMENT PRIMARY KEY,
  Title            VARCHAR(200) NOT NULL,
  Course_Code      VARCHAR(50)  DEFAULT '',
  Course_Name      VARCHAR(150) DEFAULT '',
  ExamType         VARCHAR(30)  NOT NULL DEFAULT 'Midterm',
  Department       VARCHAR(120) NOT NULL,
  Semester         VARCHAR(20)  NOT NULL,
  Year             VARCHAR(4)   NOT NULL,
  Details          TEXT,
  File_Path        VARCHAR(255) NOT NULL,
  Answer_note_Path VARCHAR(255) DEFAULT '',
  Num_of_downloads INT DEFAULT 0,
  Uploaded_by      VARCHAR(20) NULL,
  posted_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (Uploaded_by) REFERENCES users(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS faculty (
  Faculty_listing_id INT AUTO_INCREMENT PRIMARY KEY,
  Name               VARCHAR(100) NOT NULL,
  Designation        VARCHAR(100) NOT NULL,
  Email              VARCHAR(150) NOT NULL,
  Department         VARCHAR(120) NOT NULL,
  Image              VARCHAR(500) DEFAULT '',
  Counseling_Hour    VARCHAR(100) DEFAULT ''
);

-- ===================== BOOKS & EQUIPMENT =====================
CREATE TABLE IF NOT EXISTS books (
  Listing_id     INT AUTO_INCREMENT PRIMARY KEY,
  Title          VARCHAR(255) NOT NULL,
  Course         VARCHAR(100) NOT NULL,
  Edition        VARCHAR(50)  DEFAULT '',
  Asking_Type    ENUM('Rent', 'Buy', 'Lend') NOT NULL,
  Book_Condition ENUM('New', 'Like New', 'Good', 'Fair', 'Poor') NOT NULL,
  Price          DECIMAL(10,2) NULL,          -- NULL for Lend (free)
  Review         TEXT,
  Photo_Path     VARCHAR(255) DEFAULT '',
  Uploaded_by    VARCHAR(20) NOT NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (Uploaded_by) REFERENCES users(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS equipment (
  Equipment_id        INT AUTO_INCREMENT PRIMARY KEY,
  Title               VARCHAR(255) NOT NULL,
  Description         TEXT,
  Picture_Path        VARCHAR(255) DEFAULT '',
  Asking_Type         ENUM('Rent', 'Buy', 'Lend') NOT NULL,
  Equipment_Condition ENUM('New', 'Like New', 'Good', 'Fair', 'Poor') NOT NULL,
  Price               DECIMAL(10,2) NULL,     -- NULL for Lend (free)
  Uploaded_by         VARCHAR(20) NOT NULL,
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (Uploaded_by) REFERENCES users(student_id) ON DELETE CASCADE
);

-- ===================== DISCUSSION =====================
CREATE TABLE IF NOT EXISTS discussions (
  discussion_id INT AUTO_INCREMENT PRIMARY KEY,
  Title         VARCHAR(200) NOT NULL,
  Content       TEXT NOT NULL,
  Tags          VARCHAR(200) NOT NULL DEFAULT '',
  Posted_by     VARCHAR(20) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (Posted_by) REFERENCES users(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS discussion_comments (
  Comment_id    INT AUTO_INCREMENT PRIMARY KEY,
  discussion_id INT NOT NULL,
  Parent_id     INT NULL,                 -- NULL = comment, otherwise a reply
  Content       TEXT NOT NULL,
  Commented_by  VARCHAR(20) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (discussion_id) REFERENCES discussions(discussion_id) ON DELETE CASCADE,
  FOREIGN KEY (Parent_id) REFERENCES discussion_comments(Comment_id) ON DELETE CASCADE,
  FOREIGN KEY (Commented_by) REFERENCES users(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS discussion_upvotes (
  discussion_id INT NOT NULL,
  student_id    VARCHAR(20) NOT NULL,
  PRIMARY KEY (discussion_id, student_id),
  FOREIGN KEY (discussion_id) REFERENCES discussions(discussion_id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comment_upvotes (
  Comment_id INT NOT NULL,
  student_id VARCHAR(20) NOT NULL,
  PRIMARY KEY (Comment_id, student_id),
  FOREIGN KEY (Comment_id) REFERENCES discussion_comments(Comment_id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS discussion_reports (
  Report_id     INT AUTO_INCREMENT PRIMARY KEY,
  discussion_id INT NOT NULL,
  Reported_by   VARCHAR(20) NOT NULL,
  Reason        VARCHAR(255) NOT NULL DEFAULT '',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_report_per_user (discussion_id, Reported_by),
  FOREIGN KEY (discussion_id) REFERENCES discussions(discussion_id) ON DELETE CASCADE,
  FOREIGN KEY (Reported_by) REFERENCES users(student_id) ON DELETE CASCADE
);

-- ===================== EVENTS =====================
CREATE TABLE IF NOT EXISTS events (
  event_id     INT AUTO_INCREMENT PRIMARY KEY,
  Title        VARCHAR(200) NOT NULL,
  Description  TEXT,
  Event_Date   DATETIME NOT NULL,
  Place        VARCHAR(200) NOT NULL,
  Organizer    VARCHAR(150) NOT NULL,
  Event_Type   VARCHAR(50)  NOT NULL,
  Poster_Path  VARCHAR(255) DEFAULT '',
  Created_by   VARCHAR(20) NOT NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (Created_by) REFERENCES users(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS event_interests (   -- the "joins" relationship
  event_id   INT NOT NULL,
  student_id VARCHAR(20) NOT NULL,
  PRIMARY KEY (event_id, student_id),
  FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(student_id) ON DELETE CASCADE
);

-- ===================== ALUMNI CONNECT =====================
CREATE TABLE IF NOT EXISTS alumni_cards (
  Alumni_id       INT AUTO_INCREMENT PRIMARY KEY,
  student_id      VARCHAR(20) NOT NULL UNIQUE,   -- one account, one card
  Photo_Path      VARCHAR(255) DEFAULT '',       -- empty = use the profile picture
  Contact_Email   VARCHAR(150) NOT NULL,
  Batch           VARCHAR(20)  NOT NULL,
  Department      VARCHAR(120) NOT NULL,
  Graduation_Year SMALLINT NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(student_id) ON DELETE CASCADE
);

-- ===================== CGPA TRACKER =====================
CREATE TABLE IF NOT EXISTS sgpa_records (
  Record_id  INT AUTO_INCREMENT PRIMARY KEY,
  student_id VARCHAR(20) NOT NULL,
  Semester   VARCHAR(20) NOT NULL,
  Year       VARCHAR(4)  NOT NULL,
  SGPA       DECIMAL(3,2) NOT NULL,
  Credits    DECIMAL(4,1) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_record_per_semester (student_id, Semester, Year),
  FOREIGN KEY (student_id) REFERENCES users(student_id) ON DELETE CASCADE
);