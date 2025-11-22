import { useState } from 'react';
import UploadScreen from './components/UploadScreen';
import NotificationsScreen from './components/NotificationsScreen';

function App() {
  const [activeScreen, setActiveScreen] = useState('upload');

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-2xl font-bold text-gray-800">CloudSOC</h1>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                <button
                  onClick={() => setActiveScreen('upload')}
                  className={`${
                    activeScreen === 'upload'
                      ? 'border-blue-500 text-gray-900'
                      : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                  } inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}
                >
                  Upload Network Requests
                </button>
                <button
                  onClick={() => setActiveScreen('notifications')}
                  className={`${
                    activeScreen === 'notifications'
                      ? 'border-blue-500 text-gray-900'
                      : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                  } inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}
                >
                  Malicious Request Notifications
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {activeScreen === 'upload' && <UploadScreen />}
        {activeScreen === 'notifications' && <NotificationsScreen />}
      </main>
    </div>
  );
}

export default App;
