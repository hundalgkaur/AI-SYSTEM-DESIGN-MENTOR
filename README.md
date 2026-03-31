# AI System Design Mentor

A full-stack application that provides AI-powered feedback and suggestions for system design architectures.

## Project Structure

```
ai-system-design-mentor/
├── client/                 # React frontend
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── index.js
│   │   └── index.css
│   ├── package.json
│   └── .gitignore
│
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── config/        # Configuration files
│   │   │   └── index.js
│   │   ├── controllers/   # Request handlers
│   │   │   └── designController.js
│   │   ├── routes/        # API routes
│   │   │   ├── index.js
│   │   │   └── designRoutes.js
│   │   ├── services/      # Business logic
│   │   │   └── designService.js
│   │   ├── utils/         # Utility functions
│   │   │   ├── errorHandler.js
│   │   │   └── logger.js
│   │   └── server.js      # Express app setup
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
│
└── README.md
```

## Setup Instructions

### Backend Setup

1. Navigate to the server directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

The server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the client directory:
   ```bash
   cd client
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

The client will run on `http://localhost:3000`

## API Endpoints

### POST /api/design

Analyze a system design prompt and receive AI-powered suggestions.

**Request Body:**
```json
{
  "prompt": "Design a URL shortener like bit.ly"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "prompt": "Design a URL shortener like bit.ly",
    "suggestions": [...],
    "components": [...],
    "estimatedComplexity": "Medium",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

### GET /api/health

Health check endpoint to verify the API is running.

## Tech Stack

### Frontend
- React 18
- Axios for API calls
- CSS3 for styling

### Backend
- Node.js
- Express.js
- CORS
- Helmet (security)
- Morgan (logging)
- dotenv (environment variables)

## Future Enhancements

- [ ] Integrate with AI services (OpenAI, Claude, etc.)
- [ ] Add user authentication
- [ ] Store design history in database
- [ ] Add diagram generation
- [ ] Implement real-time collaboration
- [ ] Add export to PDF/PNG functionality
