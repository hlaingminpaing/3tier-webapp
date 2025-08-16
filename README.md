# 3-Tier Web Application POC

This project is a proof-of-concept for a 3-tier web application using the following technologies:

- **Frontend (Client):** React, Vite, TypeScript
- **Backend (API):** Node.js, Express, TypeScript, Prisma
- **Database (Data):** MySQL (running in Docker for local development)

## Prerequisites

- [Node.js](https://nodejs.org/) (v16 or later)
- [Docker](https://www.docker.com/get-started) and [Docker Compose](https://docs.docker.com/compose/install/)
- An [AWS Account](https://aws.amazon.com/premiumsupport/knowledge-center/create-and-activate-aws-account/)

---

## Local Development Guide

Follow these steps to run the application on your local machine.

### 1. Start the Database
Start the MySQL database using Docker Compose.
```bash
docker-compose up -d
```

### 2. Set Up the Backend (API)
In a new terminal, navigate to the `api` directory, install dependencies, and run the database migrations.
```bash
cd api
npm install
npx prisma migrate dev --name init
npm run dev
```
The API server will be running at `http://localhost:3001`.

### 3. Set Up the Frontend (Client)
In a separate terminal, navigate to the `client` directory, install dependencies, and start the development server.
```bash
cd client
npm install
npm run dev
```
The React application will be running at `http://localhost:5173`.

### 4. Test the Application
Open your web browser and go to `http://localhost:5173`. You should see the user list fetched from your local API.

---

## AWS Deployment Guides

Here are three different ways to deploy this application to AWS.

### Tier 3: Setting Up the Database in Amazon RDS
All three options below will use a managed MySQL database on AWS RDS. You only need to do this once.

1.  **Navigate to the RDS Dashboard** in the AWS Console.
2.  **Create a new database:**
    *   Choose **"Standard Create"** and select **"MySQL"**.
    *   Use the **"Free tier"** template.
    *   **Settings:** Set a **DB instance identifier** (e.g., `webapp-db-instance`), a **master username**, and a **master password**.
    *   **Connectivity:**
        *   Under **"Additional connectivity configuration"**, set **"Publicly accessible"** to **"No"**.
        *   For **"VPC security group"**, choose **"Create new"** and name it `rds-sg`.
3.  **Launch the database.**
4.  Once the database is available, find and copy its **Endpoint** from the "Connectivity & security" tab.

---

### Option 1: Frontend on S3/CloudFront, Backend on EC2 (Recommended for Production)

This is a standard, highly scalable, and performant serverless approach for the frontend.

#### Step 1: Deploy the Backend to an EC2 Instance
1.  **Launch an EC2 instance** (`t2.micro`, Amazon Linux 2). Name it `backend-server`.
2.  **Configure Security Group:** Create a new security group `backend-sg` with inbound rules for:
    *   **SSH** (port 22) from your IP.
    *   **Custom TCP** (port 3001) from anywhere (`0.0.0.0/0`).
3.  **Configure RDS Security Group:** Edit the inbound rules for `rds-sg` to allow `MYSQL/Aurora` (port 3306) traffic from the `backend-sg` security group.
4.  **Connect to your EC2 instance** via SSH, install Node.js (with `nvm`), and clone your repository.
5.  **Set up the API:**
    ```bash
    cd 3tier-webapp/api
    # Create and edit the .env file with your RDS DATABASE_URL
    nano .env 
    npm install
    npx prisma migrate deploy
    # Start the server with a process manager
    sudo npm install pm2 -g
    npm run build
    pm2 start dist/index.js --name api
    ```

#### Step 2: Deploy the Frontend to S3 and CloudFront
1.  **Update API Endpoint:** In `client/src/App.tsx`, change the `axios` URL to your EC2 instance's public DNS name.
    ```typescript
    const response = await axios.get('http://<your-ec2-public-dns-name>:3001/users');
    ```
2.  **Build the Frontend:**
    ```bash
    cd client
    npm install
    npm run build
    ```
3.  **Create an S3 Bucket:** Create a new public S3 bucket and upload the contents of the `client/build` (or `dist`) folder to it.
4.  **Enable Static Website Hosting** in the bucket's properties.
5.  **Create a CloudFront Distribution:** Create a new distribution, setting your S3 bucket as the origin. Set the **Default root object** to `index.html`.
6.  **Access your app** using the CloudFront distribution's domain name.

---

### Option 2: Frontend on EC2, Backend on another EC2

This approach uses separate virtual servers for the frontend and backend.

#### Step 1: Deploy the Backend
Follow **Step 1** from **Option 1** to deploy your backend to an EC2 instance (`backend-server`).

#### Step 2: Deploy the Frontend to a Second EC2 Instance
1.  **Launch a new EC2 instance** (`t2.micro`, Amazon Linux 2). Name it `frontend-server`.
2.  **Configure Security Group:** Create a new security group `frontend-sg` with inbound rules for:
    *   **SSH** (port 22) from your IP.
    *   **HTTP** (port 80) from anywhere (`0.0.0.0/0`).
3.  **Connect to the frontend EC2 instance** via SSH, install Node.js, and clone your repository.
4.  **Update API Endpoint:** In `client/src/App.tsx`, change the `axios` URL to your `backend-server`'s public DNS name.
5.  **Build and Serve the Frontend:**
    ```bash
    cd 3tier-webapp/client
    npm install
    npm run build
    # Install a simple static server
    sudo npm install -g serve
    # Serve the build folder on port 80
    sudo serve -s dist -l 80
    ```
6.  **Access your app** using the `frontend-server`'s public IP address.

---

### Option 3: Frontend & Backend on a Single EC2 (Simplified/Cost-Effective)

This method runs both the client and server on one machine, which is great for smaller projects.

#### Step 1: Modify the Code
1.  **Update `api/src/index.ts`** to serve the frontend's static files and prefix API routes with `/api`. See the code in the previous response for the exact implementation.
2.  **Update `client/src/App.tsx`** to use a relative path for the API call: `axios.get('/api/users')`.

#### Step 2: Deploy to a Single EC2 Instance
1.  **Launch one EC2 instance** and create a security group allowing inbound traffic for **SSH** (port 22), **HTTP** (port 80), and your app's port (`3001`).
2.  **Configure RDS Security Group** to allow traffic from this EC2 instance's security group.
3.  **Connect to the EC2 instance**, install Node.js, and clone your repository.
4.  **Build the Frontend:**
    ```bash
    cd 3tier-webapp/client
    npm install
    npm run build
    ```
5.  **Set up and Run the Backend:**
    ```bash
    cd ../api
    # Create and configure your .env file
    nano .env
    npm install
    npx prisma migrate deploy
    npm run build
    # Start the unified server with pm2
    sudo npm install pm2 -g
    pm2 start dist/index.js --name app
    ```
6.  **Set up a Reverse Proxy (Nginx):** Configure Nginx to forward incoming traffic from port 80 to your Node.js app on port 3001. This is the standard way to expose a Node.js app.
7.  **Access your app** using the EC2 instance's public IP address.
