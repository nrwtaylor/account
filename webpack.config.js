const path = require('path');

module.exports = {
  entry: './src/index.js', // Adjust this to your entry point
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.js',
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/, // Match both .js and .jsx files
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
        },
      },
      // Add other loaders here if needed (e.g., for CSS, images, etc.)
    ],
  },
  resolve: {
    extensions: ['', '.js', '.jsx'], // Resolve these extensions
  },
  // Other configurations (devServer, plugins, etc.) can go here
};
