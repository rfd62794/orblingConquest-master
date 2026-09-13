# Orbling Conquest

Orbling Conquest is a turn-based RPG web app where you crash-land on an uncharted planet and must use your ship's Synthesis Lab to research, train, and breed Orblings. Survive, explore, and thrive through strategic battles, crafting, and AI-powered encounters.

---

## 🚀 Getting Started

1. **Clone the repository:**

   ```sh
   git clone https://github.com/rfd62794/orblingConquest-master.git
   cd orblingConquest-master
   ```

2. **Install dependencies:**

   ```sh
   npm install
   ```

3. **Run the development server:**

   ```sh
   npm run dev
   ```

4. **Open your browser:**

   Visit [http://localhost:3000](http://localhost:3000)

---

## ✨ Features

- **Battle:** Engage in turn-based combat with wild creatures and rival Orblings.
- **Crafting:** Use resources to craft items and upgrades.
- **Exploration:** Discover new areas, secrets, and story events.
- **Orblings:** Train, breed, and manage your Orbling companions.
- **Story:** Experience a branching narrative with AI-powered encounters.
- **AI Integration:** Dynamic content and encounters powered by GoogleAI (Genkit).
- **Firebase Integration:** Real-time data, authentication, and cloud saves.

---

## 🕹 Usage

- Navigate via the homepage feature cards.
- Battle, craft, explore, and manage Orblings using the sidebar or main menu.
- Progress is saved automatically if you are logged in.

---

## 🛠 Development

- **Type Checking:**

  ```sh
  npm run typecheck
  ```

- **Linting:**

  ```sh
  npm run lint
  ```

- **Testing:**

  ```sh
  # Run all tests
  npm test

  # Run tests in watch mode (for development)
  npm run test:watch

  # Run tests with coverage report
  npm run test:coverage
  ```

- **Build for Production:**

  ```sh
  npm run build
  npm start
  ```

---

## ⚙️ Environment Variables

Create a `.env` file in the root with the following (example):

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
GENKIT_API_KEY=your_genkit_api_key
```

---

## 📁 Project Structure

- `src/app/` — Main app routes and pages
- `src/components/` — Reusable UI components
- `src/services/` — Game, AI, and Firebase logic
- `src/ai/` — AI integration and config
- `src/hooks/` — Custom React hooks
- `src/data/` — Static or seed data

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you would like to change.

---

## 📄 License

[MIT](LICENSE)
