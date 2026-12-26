-- The highest committed release is the only active publication. A draft is never read by the app.
CREATE TABLE drafts(batch TEXT NOT NULL,seq INTEGER NOT NULL,body TEXT NOT NULL CHECK(json_valid(body)),created INTEGER NOT NULL DEFAULT(unixepoch()),PRIMARY KEY(batch,seq));
CREATE TABLE releases(id INTEGER PRIMARY KEY,base INTEGER NOT NULL CHECK(id=base+1),batch TEXT UNIQUE NOT NULL,editor TEXT NOT NULL,reason TEXT NOT NULL,created INTEGER NOT NULL DEFAULT(unixepoch()),course TEXT NOT NULL CHECK(json_valid(course)),total INTEGER NOT NULL CHECK(total>0),rollback INTEGER REFERENCES releases(id));
CREATE TABLE questions(id TEXT NOT NULL,version INTEGER NOT NULL REFERENCES releases(id),epoch INTEGER NOT NULL,payload TEXT NOT NULL CHECK(json_extract(payload,'$.id')=id),PRIMARY KEY(id,version));
CREATE TABLE release_items(release INTEGER NOT NULL REFERENCES releases(id),qid TEXT NOT NULL,version INTEGER NOT NULL,slot INTEGER NOT NULL,PRIMARY KEY(release,qid),FOREIGN KEY(qid,version) REFERENCES questions(id,version));
CREATE INDEX by_lesson ON release_items(release,slot);
CREATE TRIGGER publish BEFORE INSERT ON releases BEGIN
 SELECT CASE WHEN NEW.base!=COALESCE((SELECT MAX(id) FROM releases),0) THEN RAISE(ABORT,'stale release') END;
END;
CREATE TRIGGER install AFTER INSERT ON releases BEGIN
 INSERT INTO questions(id,version,epoch,payload)
 SELECT json_extract(j.value,'$.id'),NEW.id,json_extract(j.value,'$.epoch'),json_extract(j.value,'$.q')
 FROM drafts d,json_each(d.body) j WHERE d.batch=NEW.batch AND json_type(j.value,'$.q')='object';
 INSERT INTO release_items(release,qid,version,slot)
 SELECT NEW.id,json_extract(j.value,'$.id'),json_extract(j.value,'$.version'),json_extract(j.value,'$.slot')
 FROM drafts d,json_each(d.body) j WHERE d.batch=NEW.batch;
 SELECT CASE WHEN NEW.total!=(SELECT count(*) FROM release_items WHERE release=NEW.id) THEN RAISE(ABORT,'incomplete batch') END;
 DELETE FROM drafts WHERE batch=NEW.batch;
END;
