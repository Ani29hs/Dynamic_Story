# Dynamic Story Branching Engine

A full-stack interactive fiction platform and branching narrative system powered by **React + Vite**, **Node.js / Express**, and **MongoDB Atlas**.

- **Live React Frontend (Vercel):** [https://dynamic-story-react.vercel.app/](https://dynamic-story-react.vercel.app/)
- **Live Backend API (Render):** [https://dynamic-story.onrender.com](https://dynamic-story.onrender.com)

---

## Overview

The Dynamic Story Branching Engine is an interactive storytelling platform that enables creators to author branching narratives and readers to explore choice-driven story paths. Built on a Directed Acyclic Graph (DAG) architecture, the platform enforces story integrity—preventing orphaned scenes and infinite loops—while providing readers with features such as Time-Warp rewind mechanics, real-time audio narration, 3D activity tracking, and community discussions.

![Dynamic Story Engine - Hero Showcase](docs/screenshots/landing_hero.png)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Application Flow](#application-flow)
- [Technology Stack](#technology-stack)
- [Project Directory Structure](#project-directory-structure)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Install Dependencies](#2-install-dependencies)
  - [3. Environment Configuration](#3-environment-configuration)
  - [4. Start the Backend Server](#4-start-the-backend-server)
  - [5. Start the Frontend Client](#5-start-the-frontend-client)
  - [6. Access the Application](#6-access-the-application)
- [Default Credentials](#default-credentials)
- [API Reference](#api-reference)
- [Troubleshooting](#troubleshooting)

---

## Key Features

### 1. Interactive Story Reader
- **Directed Graph Narrative Engine**: Choices act as directed edges transitioning readers between narrative scene vertices.
- **Time-Warp Retreat**: Allows readers to step back to prior scenes and alter decisions without restarting the story.
- **Audio Narration Mode**: Built-in speech synthesis engine utilizing the Web Speech API with adjustable rate, pitch, and voice presets.
- **Decision History & Path Tracking**: Real-time HUD showing traversal trails and decision counts.

![Interactive Story Reader](docs/screenshots/story_reader.png)

---

### 2. Story Library and Genre Filtering
- **Dynamic Catalog**: Displays published stories with cover images, scene counts, view totals, and average star ratings.
- **Search & Multi-Genre Filter**: Instant client-side search by title or author, with filters for Fantasy, Mystery, Horror, Adventure, Sci-Fi, Cyberpunk, and Romance.
- **Endings Showcase Counter**: Live indicator showing reader completion status against total story endings.

![Story Library Catalog](docs/screenshots/story_library.png)

---

### 3. Community Reviews and Rating Analytics
- **Verified Reader Reviews**: 1 to 5 star ratings with detailed written feedback.
- **Rating Breakdown Histogram**: Automated distribution metrics calculating percentages across all star tiers.
- **Discussion System**: Nested comment threads supporting user responses, timestamp tracking, and community likes.

![Reviews and Ratings Breakdown](docs/screenshots/reviews_modal.png)

---

### 4. Community Pitch Incubator
- **User-Generated Story Ideas**: Readers submit story premises, genre classifications, and narrative dilemmas to earn +20 XP.
- **Editorial Review System**: Admins review, approve, or reject submissions and provide feedback comments.

![Community Pitch Studio](docs/screenshots/pitch_studio.png)

---

### 5. Reader Profile and 3D Skyline Activity
- **Reader Progress Dashboard**: Displays Total XP, Stories Read, Endings Discovered, and earned milestone badges.
- **3D Reading Skyline**: WebGL-powered isometric activity visualization tracking daily reading sessions.

![Reader Profile and 3D Skyline](docs/screenshots/reader_profile.png)

---

### 6. Admin Story Management & Scene Editor
- **Full CRUD Management**: Create, update, preview, and delete stories.
- **Node Graph Authoring**: Visually define scene vertices, choice edges, start nodes, and win/loss ending flags.
- **Sample Data Restoration**: Built-in restore function allowing instant seeding of pre-configured sample stories.

---

### 7. Authentication and Security
- **Role-Based Access Control**: Differentiates between Reader and Admin accounts.
- **JWT Authorization**: Stateless Bearer token verification on protected endpoints.
- **Password Security**: Passwords hashed with bcrypt (salt factor: 10).

![Authentication Portal](docs/screenshots/login_portal.png)

---

## System Architecture

```
+-----------------------------------------------------------------------------------+
|                            CLIENT LAYER (React + Vite - FE/)                      |
|                                                                                   |
|  [ LandingPage ]      [ StoriesPage ]       [ PlayPage ]      [ AdminDashboard ]  |
|   /                    /stories              /play/:storyId    /admin             |
|   Landing showcase     3D Pack & Lineup      Reader & TTS      Editor & Preview   |
|                                                                                   |
|       Shared Auth & Cached REST Client: AuthContext.jsx, axiosClient.js,          |
|       queryCache.js                                                               |
+-----------------------------------------------------------------------------------+
                                         |
                                         | HTTP / JSON (REST API)
                                         v
+-----------------------------------------------------------------------------------+
|                          BACKEND API LAYER (Express - CE2/)                       |
|                                                                                   |
|  [ Routing & Middleware ]                                                         |
|   - Compression & CORS Middleware                                                 |
|   - JSON Body Parser (10MB Payload Limit)                                         |
|   - authMiddleware.js (JWT Verification)                                          |
|                                                                                   |
|  [ Controllers ]                                                                  |
|   - authController.js     : Registration, Login, Profile, Onboarding State        |
|   - storyController.js    : Stories, Nodes, Choices, Projections, View Counts     |
|   - sessionController.js  : Reading Sessions & Retreat Paths                      |
|   - pitchController.js    : Reader Story Proposals & Review                       |
|   - reviewController.js   : Ratings, Star Breakdown Analytics                     |
|   - commentController.js  : Community Comments & Replies                          |
|   - userController.js     : XP Management, Badges, Profiles                       |
+-----------------------------------------------------------------------------------+
                                         |
                                         | Mongoose ODM (Object Data Modeling)
                                         v
+-----------------------------------------------------------------------------------+
|                               DATABASE LAYER (MongoDB)                            |
|                                                                                   |
|  [ Collections ]                                                                  |
|   - users           : Credentials, Roles, XP, Badges, Onboarding, Endings         |
|   - stories         : Metadata, Scene Vertices, Directed Edges, Endings           |
|   - storysessions   : Active Reader Sessions, Visited Nodes, Retreat Stack        |
|   - readerstories   : Reader Pitch Proposals & Status Lifecycle                   |
|   - reviews         : Star Ratings (1-5) and Written Story Critiques              |
|   - comments        : Nested Discussion Threads and Reactions                     |
+-----------------------------------------------------------------------------------+
```

---

## Application Flow

```
[ Visitor / Reader ]
        |
        v
+--------------------+      Create Account       +--------------------+
|    Landing Page    | ------------------------> |    Signup Page     |
|        (/)         |                           |     (/signup)      |
+--------------------+                           +--------------------+
        |                                                  |
        | Log In                                           v
        +------------------------------------->  +--------------------+
                                                 |     Login Page     |
                                                 |      (/login)      |
                                                 +--------------------+
                                                           |
                                  +------------------------+------------------------+
                                  | Role === "Reader"                               | Role === "Admin"
                                  v                                                 v
                      +-----------------------+                         +-----------------------+
                      |     Story Library     |                         |    Admin Dashboard    |
                      |      (/stories)       |                         |       (/admin)        |
                      +-----------------------+                         +-----------------------+
                                  |                                                 |
            +---------------------+---------------------+                           |-- Manage Stories
            |                     |                     |                           |-- Review Pitches
            v                     v                     v                           |-- Moderate Comments
  +-------------------+ +-------------------+ +-------------------+                 v
  |    Play Story     | |    Submit Pitch   | |   View Profile    |     +-----------------------+
  |  (/play/:storyId) | | (Pitch Incubator) | |    (/profile)     |     |   Story Scene Editor  |
  +-------------------+ +-------------------+ +-------------------+     |    (/admin/editor)    |
            |                     |                     |               +-----------------------+
            |-- Traverse Choices  |-- +20 XP Bounty     |-- 3D Skyline              |
            |-- Audio Narrator    |-- Admin Feedback    |-- XP Medallions           |-- Define Nodes
            |-- Time-Warp Rewind  |                     |-- Reading Stats           |-- Connect Choices
            |-- Unlock Endings    |                                                 |-- Preview Mode
            |-- Write Review      |                                                 |-- Publish to Readers
            v                     v                                                 v
  +-----------------------------------------------------------------------------------+
  |                       MongoDB Atlas Persistent Cloud Storage                      |
  +-----------------------------------------------------------------------------------+
```

---

## Technology Stack

| Layer | Component | Description |
|---|---|---|
| **Frontend Framework** | React 19 + Vite 8 | Component-based SPA with lazy-loaded routes (`FE/`) |
| **Routing & Styling** | React Router 7 + Tailwind CSS 4 | Client-side navigation and Neo-Brutalist editorial styling |
| **HTTP & Caching** | Axios + In-Memory Query Cache | JWT request interceptors, TTL response caching, request deduplication |
| **Runtime Environment** | Node.js | Asynchronous JavaScript server runtime (v18+) |
| **Backend Framework** | Express.js 4.x | REST API framework with compression & CORS (`CE2/`) |
| **Database** | MongoDB Atlas | Cloud-hosted NoSQL document database |
| **ODM Library** | Mongoose 8.x | Schema-based data modeling, projections, and compound indexes |
| **Authentication** | JWT & bcryptjs | Stateless token authentication and salted password hashing |
| **Visual 3D Engine** | Canvas / Three.js & CSS 3D | Interactive 3D reading skyline & 3D collectible story pack |
| **Speech Engine** | Web Speech API | Browser-native Text-To-Speech audio narration |

---

## Project Directory Structure

```
Dynamic_Story_Branching/
│
├── FE/                                   # Active React + Vite Frontend Application
│   ├── public/                           # Static media, Lottie animations, and route CSS
│   ├── src/
│   │   ├── api/                          # axiosClient.js & queryCache.js (TTL + dedup)
│   │   ├── components/                   # Navbar, ProtectedRoute, StoryDeck, StoryCollection, etc.
│   │   ├── context/                      # AuthContext.jsx & ToastContext.jsx
│   │   ├── pages/                        # LandingPage, StoriesPage, PlayPage, ProfilePage, Admin pages
│   │   ├── styles/                       # Scoped feature & motion stylesheets
│   │   ├── utils/                        # storyHelpers.js & scriptLoader.js
│   │   ├── App.jsx                       # React Router route configuration
│   │   └── main.jsx                      # React application entrypoint
│   ├── index.html                        # Vite HTML template
│   ├── package.json                      # React frontend dependencies & build scripts
│   └── vercel.json                       # Vercel SPA rewrite configuration
│
├── CE2/                                  # Express REST API & Database Integration (Backend)
│   ├── config/
│   │   └── db.js                         # MongoDB connection & pool configuration
│   ├── controllers/
│   │   ├── authController.js             # User registration, login, profile & onboarding
│   │   ├── commentController.js          # Nested comment threads and reactions
│   │   ├── pitchController.js            # Reader community pitches
│   │   ├── reviewController.js           # Story reviews, star ratings, and analytics
│   │   ├── sessionController.js          # Reading sessions and traversal state
│   │   ├── storyController.js            # Stories, scene graph, projections & view tracking
│   │   └── userController.js             # User data, XP adjustments, and badges
│   ├── middleware/
│   │   └── authMiddleware.js             # JWT bearer verification and admin checks
│   ├── models/
│   │   ├── Comment.js                    # Comments Mongoose schema
│   │   ├── ReaderStory.js                # Pitches Mongoose schema
│   │   ├── Review.js                     # Story reviews Mongoose schema
│   │   ├── Story.js                      # Stories, scene nodes, and choices schema
│   │   ├── StorySession.js               # User traversal session schema
│   │   └── User.js                       # User credentials and progression schema
│   ├── Routes/
│   │   ├── authRoutes.js                 # /register, /login, /profile
│   │   ├── commentRoutes.js              # /Comments endpoints
│   │   ├── pitchRoutes.js                # /ReaderStories endpoints
│   │   ├── reviewRoutes.js               # /Reviews endpoints
│   │   ├── sessionRoutes.js              # /StorySessions endpoints
│   │   ├── storyRoutes.js                # /Stories endpoints
│   │   └── userRoutes.js                 # /Users endpoints
│   ├── scripts/                          # Migration & verification scripts
│   ├── utils/                            # cache.js & leanHelper.js
│   ├── .env.example                      # Environment variable template
│   ├── package.json                      # Backend dependencies
│   └── server.js                         # Application entrypoint
│
├── CE1/                                  # Legacy Vanilla HTML/CSS/JS Frontend (Archived)
│   ├── css/                              # Legacy stylesheets
│   ├── js/                               # Legacy client-side modules
│   ├── pages/                            # Legacy multi-page HTML views
│   └── Landing.html                      # Legacy home page
│
├── docs/                                 # Documentation assets
│   └── screenshots/                      # Application screenshots
│
└── package.json                          # Workspace helper scripts
```

---

## Prerequisites

Before starting, ensure you have the following installed on your machine:
- **Node.js**: Version 18.0.0 or higher ([Download Node.js](https://nodejs.org/))
- **npm**: Version 9.0.0 or higher (packaged with Node.js)
- **MongoDB**: Either a free cloud [MongoDB Atlas](https://www.mongodb.com/atlas/database) account or a locally installed MongoDB community server.

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Ani29hs/Dynamic_Story.git
cd Dynamic_Story
```

---

### 2. Install Dependencies

Install the backend (`CE2`) and React frontend (`FE`) dependencies:

```bash
# Install backend server dependencies
cd Dynamic_Story_Branching/CE2
npm install

# Install React frontend dependencies
cd ../FE
npm install
```

---

### 3. Environment Configuration

Because the repository does not track sensitive credentials, you must configure a local `.env` file for the backend server (`CE2`) and optionally for the React frontend (`FE`).

A template is provided at `Dynamic_Story_Branching/CE2/.env.example`. Create your `.env` file inside the `CE2` directory:

#### On Windows (PowerShell):
```powershell
Copy-Item Dynamic_Story_Branching\CE2\.env.example Dynamic_Story_Branching\CE2\.env
```

#### On Linux / macOS:
```bash
cp Dynamic_Story_Branching/CE2/.env.example Dynamic_Story_Branching/CE2/.env
```

Open `Dynamic_Story_Branching/CE2/.env` in your text editor and specify your connection values:

```env
# Port on which the Express server will listen
PORT=5000

# MongoDB Connection String (Atlas Cluster URI or local MongoDB instance)
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/dynamic_stories?retryWrites=true&w=majority

# Secret key used for signing JWT authentication tokens
SECRET_KEY=PASSKEY
```

> **Setting Up MongoDB Atlas (Quick Guide)**:
> 1. Create a free account at [mongodb.com/atlas](https://www.mongodb.com/atlas).
> 2. Create a free Shared Cluster (M0).
> 3. Under **Database Access**, create a user with read/write privileges (save the username and password).
> 4. Under **Network Access**, add IP address `0.0.0.0/0` (allow access from anywhere).
> 5. Click **Connect** -> **Drivers** -> Copy the connection string and paste it into `MONGO_URI` in `backend/.env`.
> 
> *Alternatively, for local MongoDB, set `MONGO_URI=mongodb://localhost:27017/dynamic_stories`.*

---

### 4. Start the Backend Server (`CE2`)

Start the Express API server:

```bash
cd Dynamic_Story_Branching/CE2
node server.js
```

Upon successful startup, the console will output:
```
Connected to MongoDB Atlas successfully
Server running on http://localhost:5000 (maxHeaderSize: 1MB)
```

---

### 5. Start the React Frontend Client (`FE`)

Open a second terminal window and start the Vite development server:

```bash
cd Dynamic_Story_Branching/FE
npm run dev
```

*(Optionally create `Dynamic_Story_Branching/FE/.env` with `VITE_API_URL=http://localhost:5000`; defaults to `http://localhost:5000`.)*

The React application will be hosted at `http://localhost:5173`.

---

### 6. Access the Application

1. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```
2. The browser opens the React Landing Page (`/`).
3. To seed initial stories and scenes, log in with the Administrator account and click **"Restore Sample Story"** in the Admin Dashboard (`/admin`).

---

## Default Credentials

| Role | Email Address | Password | Permissions |
|---|---|---|---|
| **Administrator** | `admin@gmail.com` | `admin123` | Author stories, edit scene graph, approve/reject pitches, moderate reviews |
| **Reader** | *Self-registered via signup* | *User password* | Play stories, use retreat tokens, submit pitches, write reviews, post comments |

---

## API Reference

The backend exposes a REST API running by default on `http://localhost:5000`.

### Authentication
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/register` | Register a new user account | None |
| `POST` | `/login` | Authenticate credentials and retrieve JWT | None |
| `GET` | `/profile` | Fetch authenticated user profile data | `Bearer <token>` |

### Stories & Narrative Graph
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/Stories` | List stories (filterable by `?status=published` or `?genre=...`) | User / Admin |
| `GET` | `/Stories/:id` | Retrieve full story object with scene nodes and choices | User / Admin |
| `POST` | `/Stories` | Create a new story draft | Admin |
| `PATCH` | `/Stories/:id` | Update story metadata or scene graph nodes | Admin |
| `PUT` | `/Stories/:id` | Replace entire story document | Admin |
| `DELETE` | `/Stories/:id` | Permanently delete a story | Admin |
| `POST` | `/Stories/:id/view` | Increment unique reader view counter for a story | User / Admin |
| `POST` | `/Stories/restore-sample` | Reset and restore default sample stories dataset | Admin |

### Reader Sessions
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/StorySessions` | Retrieve active reading session by `userId` and `storyId` | None |
| `POST` | `/StorySessions` | Initialize or persist a reading session | None |
| `PATCH` | `/StorySessions/:id` | Update current scene position and choice history | None |

### Community Pitches
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/ReaderStories` | List community story pitches (Admin sees all; User sees own) | User / Admin |
| `POST` | `/ReaderStories` | Submit a reader story proposal (+20 XP bounty) | User |
| `PATCH` | `/ReaderStories/:id` | Update pitch status (`approved` / `rejected`) with feedback | Admin |
| `DELETE` | `/ReaderStories/:id` | Delete a submitted pitch | User / Admin |

### Reviews & Comments
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/Reviews` | List story reviews (filterable by `?storyId=...`) | None |
| `POST` | `/Reviews` | Create or update a star review with rating | User |
| `DELETE` | `/Reviews/:id` | Delete a user review | User / Admin |
| `GET` | `/Comments` | Retrieve comments and nested reply threads for a story | None |
| `POST` | `/Comments` | Post a new top-level comment or reply | User |
| `POST` | `/Comments/:id/like` | Toggle like reaction on a comment | User |
| `DELETE` | `/Comments/:id` | Delete a comment | User / Admin |

---

## Troubleshooting

### 1. MongoDB Connection Errors
- **Symptom**: `MongoServerError: bad auth : Authentication failed` or `MongoDB connection failed`.
- **Solution**: Check that the username and password in `Dynamic_Story_Branching/CE2/.env` match your MongoDB Atlas database user. If your password contains special characters (e.g. `@`, `:`, `#`), ensure they are URL-encoded (for example, `@` becomes `%40`).
- **Symptom**: `MongooseServerSelectionError: connection timed out`.
- **Solution**: In MongoDB Atlas, go to **Network Access** and verify that IP Address `0.0.0.0/0` (Allow Access from Anywhere) is active.

### 2. Port Conflicts
- **Symptom**: `Error: listen EADDRINUSE: address already in use :::5000`.
- **Solution**: Terminate the process currently occupying port 5000, or edit `PORT=5001` in `Dynamic_Story_Branching/CE2/.env`.

### 3. Audio Narration Not Playing
- **Symptom**: Clicking "Enable Audio Mode" does not produce speech.
- **Solution**: Ensure your browser allows autoplay audio. In Chromium browsers, click anywhere on the page first, as modern browsers require user interaction before playing Web Speech API audio.

---

## License

This project is open-source and available under the standard MIT License.