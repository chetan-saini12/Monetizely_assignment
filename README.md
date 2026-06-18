# Monetizely — SaaS Quoting Tool

A web application built to define pricing catalogs and generate professional SaaS pricing quotes.

---

## 1. How to run the tool locally

Follow these steps to set up and run the project locally on your system:

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **NPM** or **Yarn**
- **PostgreSQL** instance running locally or hosted

### Setup Instructions

1. **Install Dependencies:**
   Install the necessary packages using npm:
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   - Copy the `.env.sample` file to create a `.env` file in the root directory:
     ```bash
     cp .env.sample .env
     ```
   - Open the `.env` file and configure your `DATABASE_URL` with your PostgreSQL connection string:
     ```env
     DATABASE_URL="postgresql://postgres:password@localhost:5432/monetizely?schema=public"
     ```

3. **Set Up the Database & Generate Prisma Client:**
   Initialize and run database migrations to create the tables in your PostgreSQL database, and generate the Prisma client:
   ```bash
   npx prisma db push
   npx prisma generate
   ```

4. **Start the Development Server:**
   Launch the Next.js development server:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to [http://localhost:3000](http://localhost:3000) to view the application.

---

## 2. What you would build next if you had more time

If given more time, the following features and enhancements would be prioritized:
- **Manage Application through Redux**: Implement Redux (or Redux Toolkit) for robust, predictable, and centralized application state management.
- **Implement pagination in all GET API routes**: Add pagination parameters (page, limit) to GET endpoints (such as products, features, tiers, and quotes) to handle larger datasets efficiently.
- **Implement more cases in unit testing to test more thoroughly**: Set up a testing framework (like Jest or Vitest and React Testing Library) to cover edge cases, pricing calculations, API route validations, and interactive client components.

---

## 3. Development Process & Methodology

### Core Implementation Workflow

1. After Going through requirements, I got to know we have two different module Catalog and Quote.
2. Define all the entities(Tables) and Relationship between them.
3. Decide all the fields(column) for the tables.
4. Start with catalogue module first because we need this in Quote module.
    1. Decide the UI.
    2. Based on UI and requirements. Define the API endpoints.
    3. Build UI and integrate API endpoints. (give direction to ai coding tool)
5. Repeat step 4 sub-steps for Quote Module.

### How I Use AI Tools

1. Create empty files for pages and api then ask AI agent to complete those based on requirements. This way we have more control over the app folder structure, making it highly manageable.
2. Prompts should contain more technical instructions and exact file paths in which the AI agent will make changes. This minimizes AI hallucinations and ensures changes are done exactly where planned.
3. Review any code before accepting the changes done by the AI Model (taking at most 5 minutes for 200–300 lines of code).
