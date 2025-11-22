# CloudSOC - Network Request Monitoring Application

A React.js web application for uploading network request logs to AWS SQS and receiving malicious request notifications from AWS SNS.

## Features

1. **Upload Network Request Logs**
   - Upload CSV files with network request data
   - Automatic conversion to JSON format
   - Real-time upload to AWS SQS queue
   - Live display of upload status and SQS responses

2. **Malicious Request Notifications**
   - Webhook endpoint for AWS SNS topic subscriptions
   - Real-time display of notifications
   - Tabular format for easy viewing

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- AWS Account with:
  - SQS Queue created
  - SNS Topic created
  - IAM credentials with permissions for SQS and SNS

## Installation

1. Clone the repository and navigate to the project directory:
```bash
cd cloudsoc
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` file with your AWS credentials and configuration:
- `AWS_REGION`: Your AWS region (e.g., us-east-1)
- `AWS_ACCESS_KEY_ID`: Your AWS access key ID
- `AWS_SECRET_ACCESS_KEY`: Your AWS secret access key
- `SQS_QUEUE_URL`: Your SQS queue URL
- `SNS_TOPIC_ARN`: Your SNS topic ARN (optional)
- `PORT`: Backend server port (default: 3001)
- `CLIENT_URL`: Frontend URL (default: http://localhost:5173)
- `WEBHOOK_BASE_URL`: Base URL for webhook (default: http://localhost:3001)

## Running the Application

### Development Mode

1. Start the backend server (in one terminal):
```bash
npm run server
```

2. Start the frontend development server (in another terminal):
```bash
npm run dev
```

3. Open your browser and navigate to:
```
http://localhost:5173
```

## Usage

### Upload Network Request Logs

1. Navigate to the "Upload Network Requests" screen
2. Click "Select CSV File" and choose your CSV file
3. Click "Upload" to process and send data to SQS
4. View real-time upload progress and SQS responses in the table below

**CSV Format:**
- First row should contain headers (column names)
- Each subsequent row represents a network request
- Headers will become JSON object keys
- Values will be converted to JSON object values

### Malicious Request Notifications

1. Navigate to the "Malicious Request Notifications" screen
2. Copy the webhook URL displayed at the top
3. Configure your AWS SNS topic to send notifications to this webhook URL:
   - Go to AWS SNS Console
   - Select your topic
   - Create a subscription
   - Choose "HTTPS" as protocol
   - Paste the webhook URL
   - Confirm the subscription (the app will auto-confirm)
4. Notifications will appear in real-time in the table below

## Project Structure

```
cloudsoc/
├── server.js              # Backend Express server
├── src/
│   ├── App.jsx           # Main app component with navigation
│   ├── components/
│   │   ├── UploadScreen.jsx        # CSV upload screen
│   │   └── NotificationsScreen.jsx # SNS notifications screen
│   ├── index.css         # Tailwind CSS imports
│   └── main.jsx          # React entry point
├── .env                  # Environment variables (create from .env.example)
├── package.json          # Dependencies and scripts
└── README.md            # This file
```

## Technologies Used

- **Frontend:**
  - React.js
  - Tailwind CSS
  - Socket.IO Client (for real-time updates)

- **Backend:**
  - Node.js
  - Express.js
  - AWS SDK v3 (SQS & SNS)
  - Socket.IO (for WebSocket communication)
  - Multer (for file uploads)
  - csv-parser (for CSV parsing)

## API Endpoints

- `POST /api/upload-csv` - Upload and process CSV file
- `POST /api/sns-webhook` - Webhook endpoint for SNS notifications
- `GET /api/notifications` - Get all notifications
- `GET /api/webhook-url` - Get the webhook URL

## WebSocket Events

- `sqs-upload` - Real-time SQS upload status updates
- `sns-notification` - Real-time SNS notification updates
- `notifications` - Initial notifications when client connects

## AWS IAM Permissions Required

Your AWS IAM user/role needs the following permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "sqs:SendMessage"
      ],
      "Resource": "arn:aws:sqs:*:*:*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "sns:ConfirmSubscription"
      ],
      "Resource": "*"
    }
  ]
}
```

## Troubleshooting

1. **CSV upload fails:**
   - Ensure your CSV file is properly formatted
   - Check AWS credentials in `.env`
   - Verify SQS queue URL is correct
   - Check AWS IAM permissions

2. **Notifications not appearing:**
   - Verify webhook URL is correctly configured in SNS
   - Check that SNS subscription is confirmed
   - Ensure backend server is running
   - Check browser console for WebSocket connection errors

3. **Connection issues:**
   - Ensure both frontend and backend servers are running
   - Check that ports 3001 (backend) and 5173 (frontend) are available
   - Verify CORS settings in `server.js` if accessing from different domain

## License

MIT
