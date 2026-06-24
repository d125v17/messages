## back-end
- create docker-compose file with database
- connect database based on postgres
### topics
- create topics db table (id, name)
- seed database with 20 random words
- endpoint to get all topics with ids
### users:
- create users db table (id, email, password)
- create user sign-up and login
- create auth guard based on bearer token in the header
### messages
- create messages table (id, user_id, text, topic_id)
- users can create messages with topic and text
- users can read all messages
- users can edit and delete his own messages
- endpoints protected and only logged users can use its
- messages list should maintain lazy load, sorting and filters
- when massages changed user should be informed with web-socket to reload messages table

app should contains next modules:
- topics
- users
- messages

health endpoint

unit tests

## front-end
- create new NextJs application in th front-end folder
- login page (email, password)
- sign-up page (email, password)
- messages page (only for logged users). web-socket connection to watch if messages were changed
  - messages table with lazy-load, sorting and filters
  - create new message in the bottom of the page with topic selection (dropdown, source - from db)
  - edit own messages
  - delete own messages
