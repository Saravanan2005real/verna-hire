# 🤖 Verna Hire: AI Interview System

Verna Hire is a premium AI-powered interview platform designed to streamline the recruitment process. It leverages high-performance Large Language Models (LLMs) via the **Groq API** to provide dynamic, context-aware interview experiences.

![Verna Hire Logo](./logo.png)

## 🌟 Key Features

- **Dynamic Interviewing**: Adaptive questions based on candidate responses and resume data.
- **Real-time Evaluation**: AI-driven analysis of candidate performance.
- **Seamless UX**: A modern, responsive interface built with React and Vite.
- **Secure Integration**: Environment-variable based API key management.

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- A Groq API Key (Get one at [console.groq.com](https://console.groq.com/))

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Saravanan2005real/verna-hire.git
   cd verna-hire
   ```

2. **Setup the Frontend:**
   ```bash
   cd react-app
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the `react-app` directory:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and add your Groq API key:
   ```env
   VITE_GROQ_API_KEY=gsk_your_key_here
   ```

4. **Run the Application:**
   ```bash
   npm run dev
   ```

## 🏗️ Project Structure

```text
verna-hire/
├── react-app/           # Main React application (Vite)
│   ├── src/
│   │   ├── components/  # Setup, Interview, and Results views
│   │   ├── App.jsx      # Root component & State management
│   │   └── main.jsx
│   └── .env.example     # Environment template
├── dummy_resume.txt     # Sample data for testing
├── logo.png             # Project branding
└── .gitignore           # Optimized for clean deployments
```

## 🛡️ Security Note

This project has been sanitized to remove any hardcoded API keys. Always use the `.env` file to manage secret tokens and never commit them to version control.

## 📄 License

[MIT License](LICENSE) (or specify your license)

---

Developed with ❤️ by [Saravanan](https://github.com/Saravanan2005real)
