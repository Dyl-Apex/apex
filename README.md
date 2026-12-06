# Apex Command Centre

## Setup instructions

### Prerequisites

Install the following before starting:

- **Node.js 22.19.0** and **npm 10.9.3**, the versions used for local development. npm is included with Node.js.
- **Git**, to clone the repository.
- A modern web browser.

Confirm that Node.js and npm are available:

```sh
node --version
npm --version
```

### 1. Clone the repository

```sh
git clone https://github.com/Dyl-Apex/apex.git apex-command-centre
cd apex-command-centre
```

If you received the project as a ZIP file, extract it and open a terminal in the extracted folder containing `package.json` instead.

### 2. Install dependencies

Run the following from the project root:

```sh
npm ci
```

This installs the dependency versions recorded in `package-lock.json`. Keep the lockfile so installations remain consistent. See the [npm ci documentation](https://docs.npmjs.com/cli/v11/commands/npm-ci/).

No `.env` file, API keys, database or backend service is required to run this application.

### 3. Start the application

```sh
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. The Apex Command Centre overview should appear.

If port 5173 is already in use, Vite selects the next available port. Use the **Local** URL printed in the terminal. See [Vite's server port documentation](https://vite.dev/config/server-options#server-port).

Keep the terminal running while using the application. Press **Ctrl+C** in that terminal to stop the development server. To run the application again, return to the project folder and run `npm run dev`.
