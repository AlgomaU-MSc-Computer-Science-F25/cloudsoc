import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || '';

function NotificationsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // Fetch webhook URL
    fetch(`${API_URL}/api/webhook-url`)
      .then((res) => res.json())
      .then((data) => setWebhookUrl(data.webhookUrl))
      .catch((err) => console.error('Error fetching webhook URL:', err));

    // Fetch existing notifications
    fetch(`${API_URL}/api/notifications`)
      .then((res) => res.json())
      .then((data) => setNotifications(data))
      .catch((err) => console.error('Error fetching notifications:', err));

    // Connect to Socket.IO server
    const socketUrl = API_URL || window.location.origin;
    const newSocket = io(socketUrl);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      setConnected(false);
    });

    // Listen for real-time SNS notifications
    newSocket.on('sns-notification', (notification) => {
      setNotifications((prev) => [notification, ...prev]);
    });

    // Listen for all notifications (when first connecting)
    newSocket.on('notifications', (data) => {
      setNotifications(data);
    });

    return () => {
      newSocket.close();
    };
  }, []);

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Malicious Request Notifications
          </h2>
          <div className="flex items-center space-x-2">
            <div
              className={`h-3 w-3 rounded-full ${
                connected ? 'bg-green-500' : 'bg-red-500'
              }`}
            ></div>
            <span className="text-sm text-gray-600">
              {connected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>

        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">
            Webhook URL for SNS Topic
          </h3>
          <div className="flex items-center space-x-2">
            <code className="flex-1 px-3 py-2 bg-white border border-blue-300 rounded text-sm text-gray-800 break-all">
              {webhookUrl}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(webhookUrl);
                alert('Webhook URL copied to clipboard!');
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
            >
              Copy
            </button>
          </div>
          <p className="mt-2 text-xs text-blue-700">
            Configure this URL in your AWS SNS topic subscription settings.
          </p>
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Notifications ({notifications.length})
          </h3>

          {notifications.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <p className="text-gray-500">No notifications received yet.</p>
              <p className="text-sm text-gray-400 mt-2">
                Notifications will appear here in real-time when received from SNS.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 border border-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">
                      Timestamp
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">
                      Subject
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">
                      Message
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Message ID
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {notifications.map((notification, idx) => (
                    <tr
                      key={notification.id || idx}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 border-r border-gray-300">
                        {new Date(notification.timestamp).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 border-r border-gray-300">
                        {notification.subject}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500 border-r border-gray-300">
                        <div className="max-w-md overflow-auto">
                          <pre className="text-xs bg-gray-50 p-2 rounded">
                            {typeof notification.message === 'object'
                              ? JSON.stringify(notification.message, null, 2)
                              : notification.message}
                          </pre>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        <code className="text-xs">{notification.id}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default NotificationsScreen;

