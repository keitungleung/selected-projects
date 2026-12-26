PRAGMA foreign_keys = ON;

CREATE TABLE recording (
    id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL, artist TEXT NOT NULL,
    creator_bp INTEGER NOT NULL, imprint_bp INTEGER NOT NULL, admin_bp INTEGER NOT NULL,
    CHECK (creator_bp + imprint_bp + admin_bp = 10000),
    CHECK (min(creator_bp, imprint_bp, admin_bp) >= 0)
);
CREATE TABLE manifest (
    period INTEGER NOT NULL, service TEXT NOT NULL, expected_lines INTEGER NOT NULL,
    PRIMARY KEY (period, service), CHECK (expected_lines > 0)
);
CREATE TABLE mapping (
    service TEXT NOT NULL, local_id TEXT NOT NULL, recording INTEGER NOT NULL REFERENCES recording,
    PRIMARY KEY (service, local_id)
);
-- A delivery is a full file. Rows and even whole files may be redelivered.
CREATE TABLE delivery (
    id INTEGER PRIMARY KEY, period INTEGER NOT NULL, service TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0), arrival INTEGER NOT NULL,
    FOREIGN KEY (period, service) REFERENCES manifest
);
CREATE TABLE receipt (
    delivery INTEGER NOT NULL REFERENCES delivery,
    line INTEGER NOT NULL CHECK(line > 0), local_id TEXT NOT NULL,
    zone TEXT NOT NULL, cents INTEGER NOT NULL CHECK(typeof(cents) = 'integer')
);
CREATE INDEX by_delivery ON receipt(delivery, line);
CREATE TABLE replay (cutoff INTEGER NOT NULL);
INSERT INTO replay VALUES (3);
