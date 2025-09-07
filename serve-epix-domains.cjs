const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

// MIME types for different file extensions
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.woff': 'application/font-woff',
  '.ttf': 'application/font-ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.otf': 'application/font-otf',
  '.wasm': 'application/wasm'
};

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  // Default to serving epix-domains.html for root
  let filePath = req.url === '/' ? '/epix-domains.html' : req.url;
  filePath = path.join(__dirname, filePath);

  // Get file extension
  const extname = String(path.extname(filePath)).toLowerCase();
  const mimeType = mimeTypes[extname] || 'application/octet-stream';

  // Check if file exists
  fs.access(filePath, fs.constants.F_OK, (err) => {
    if (err) {
      // File not found
      res.writeHead(404, { 'Content-Type': 'text/html' });
      res.end(`
        <html>
          <head><title>404 Not Found</title></head>
          <body>
            <h1>404 - File Not Found</h1>
            <p>The file <code>${req.url}</code> was not found.</p>
            <p><a href="/">Go to .epix Domains</a></p>
          </body>
        </html>
      `);
      return;
    }

    // Read and serve the file
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/html' });
        res.end(`
          <html>
            <head><title>500 Server Error</title></head>
            <body>
              <h1>500 - Server Error</h1>
              <p>Error reading file: ${err.message}</p>
            </body>
          </html>
        `);
        return;
      }

      // Set CORS headers for development
      res.writeHead(200, {
        'Content-Type': mimeType,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      });
      
      res.end(content, 'utf-8');
    });
  });
});

server.listen(PORT, () => {
  console.log('🌐 .epix Domains Server Started!');
console.log('🧪 Test page: http://localhost:3000/test-profile-web.html');
  console.log('');
  console.log(`📱 Open in browser: http://localhost:${PORT}`);
  console.log(`🔗 Direct link: http://localhost:${PORT}/epix-domains.html`);
  console.log('');
  console.log('✅ This will fix MetaMask detection issues!');
  console.log('✅ All wallet functionality will work properly');
  console.log('');
  console.log('Press Ctrl+C to stop the server');
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Server shutting down...');
  server.close(() => {
    console.log('✅ Server stopped');
    process.exit(0);
  });
});
