#!/bin/bash

echo "🏃 GaitKeeper Setup Script"
echo "=========================="
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found!"
    echo ""
    echo "Please create a .env file with the following content:"
    echo ""
    echo 'DATABASE_URL="file:./dev.db"'
    echo 'ANTHROPIC_API_KEY="your_anthropic_api_key_here"'
    echo ""
    echo "Get your Anthropic API key at: https://console.anthropic.com/"
    echo ""
    read -p "Press Enter after creating .env file..."
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
else
    echo "✅ Dependencies already installed"
fi

# Check if database exists
if [ ! -f "prisma/dev.db" ]; then
    echo "🗄️  Initializing database..."
    npx prisma generate
    npx prisma db push
else
    echo "✅ Database already initialized"
fi

# Create uploads directory
mkdir -p public/uploads/videos
echo "✅ Created uploads directory"

echo ""
echo "✨ Setup complete!"
echo ""
echo "To start the development server, run:"
echo "  npm run dev"
echo ""
echo "Then open http://localhost:3000 in your browser"
