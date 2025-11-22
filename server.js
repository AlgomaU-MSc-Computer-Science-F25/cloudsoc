import express from 'express';
import multer from 'multer';
import csv from 'csv-parser';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { SNSClient, SubscribeCommand, ConfirmSubscriptionCommand } from '@aws-sdk/client-sns';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { Readable } from 'stream';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// AWS Configuration
const sqsClient = new SQSClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  }
});

const snsClient = new SNSClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  }
});

const SQS_QUEUE_URL = process.env.SQS_QUEUE_URL || '';
const SNS_TOPIC_ARN = process.env.SNS_TOPIC_ARN || '';

// Configure multer for file upload
const upload = multer({ storage: multer.memoryStorage() });

// Store for SNS notifications
const notifications = [];

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Send existing notifications to newly connected client
  socket.emit('notifications', notifications);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// CSV Upload and SQS Processing Endpoint
app.post('/api/upload-csv', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const results = [];
    const stream = Readable.from(req.file.buffer.toString());
    
    // Parse CSV
    stream
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        const uploadResults = [];
        
        // Process each row and send to SQS
        for (let i = 0; i < results.length; i++) {
          const row = results[i];
          try {
            const command = new SendMessageCommand({
              QueueUrl: SQS_QUEUE_URL,
              MessageBody: JSON.stringify(row),
              MessageAttributes: {
                'ContentType': {
                  DataType: 'String',
                  StringValue: 'application/json'
                }
              }
            });
            
            const response = await sqsClient.send(command);
            
            uploadResults.push({
              index: i + 1,
              data: row,
              sqsResponse: {
                MessageId: response.MessageId,
                MD5OfBody: response.MD5OfBody,
                status: 'success'
              }
            });
            
            // Emit real-time update via Socket.IO
            io.emit('sqs-upload', {
              index: i + 1,
              data: row,
              sqsResponse: {
                MessageId: response.MessageId,
                MD5OfBody: response.MD5OfBody,
                status: 'success'
              }
            });
          } catch (error) {
            uploadResults.push({
              index: i + 1,
              data: row,
              sqsResponse: {
                status: 'error',
                error: error.message
              }
            });
            
            // Emit error update
            io.emit('sqs-upload', {
              index: i + 1,
              data: row,
              sqsResponse: {
                status: 'error',
                error: error.message
              }
            });
          }
        }
        
        res.json({
          success: true,
          totalRows: results.length,
          results: uploadResults
        });
      })
      .on('error', (error) => {
        res.status(500).json({ error: 'Error parsing CSV: ' + error.message });
      });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// SNS Webhook Endpoint
app.post('/api/sns-webhook', express.text({ type: 'text/plain' }), async (req, res) => {
  try {
    const message = JSON.parse(req.body);
    // Handle SNS subscription confirmation
    if (message.Type === 'SubscriptionConfirmation') {
      const subscribeCommand = new ConfirmSubscriptionCommand({
        TopicArn: message.TopicArn,
        Token: message.Token
      });
      
      await snsClient.send(subscribeCommand);
      res.status(200).send('Subscription confirmed');
      return;
    }
    
    // Handle SNS notification
    if (message.Type === 'Notification') {
      const notification = {
        id: message.MessageId,
        timestamp: new Date().toISOString(),
        subject: message.Subject || 'No Subject',
        message: JSON.parse(message.Message),
        topicArn: message.TopicArn
      };
      
      notifications.push(notification);
      
      // Keep only last 100 notifications
      if (notifications.length > 100) {
        notifications.shift();
      }
      
      // Emit to all connected clients
      io.emit('sns-notification', notification);
      
      res.status(200).send('Notification received');
      return;
    }
    
    res.status(200).send('OK');
  } catch (error) {
    console.error('Error processing SNS webhook:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all notifications
app.get('/api/notifications', (req, res) => {
  res.json(notifications);
});

// Get webhook URL
app.get('/api/webhook-url', (req, res) => {
  const baseUrl = process.env.WEBHOOK_BASE_URL || `http://localhost:${process.env.PORT || 3001}`;
  res.json({ webhookUrl: `${baseUrl}/api/sns-webhook` });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Webhook URL: http://localhost:${PORT}/api/sns-webhook`);
});

