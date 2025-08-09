#!/bin/bash

echo "🔍 FMovies Popup Blocker - File Integrity Check"
echo "==============================================="
echo ""

# Check if we're in the right directory
if [ ! -f "manifest.json" ]; then
    echo "❌ Error: manifest.json not found. Please run this script from the extension directory."
    exit 1
fi

echo "📁 Checking essential files..."
echo ""

# List of required files
required_files=(
    "manifest.json"
    "content.js" 
    "background.js"
    "injected.js"
    "popup.html"
    "popup.js"
    "styles.css"
    "README.md"
    "icons/icon16.png"
    "icons/icon32.png"
    "icons/icon48.png"
    "icons/icon128.png"
)

missing_files=()
present_files=()

for file in "${required_files[@]}"; do
    if [ -f "$file" ]; then
        size=$(ls -lah "$file" | awk '{print $5}')
        echo "✅ $file ($size)"
        present_files+=("$file")
    else
        echo "❌ $file (MISSING)"
        missing_files+=("$file")
    fi
done

echo ""
echo "📊 Summary:"
echo "  Present files: ${#present_files[@]}"
echo "  Missing files: ${#missing_files[@]}"
echo ""

if [ ${#missing_files[@]} -eq 0 ]; then
    echo "🎉 All essential files are present!"
    echo ""
    echo "🚀 Extension is ready to load in Chrome:"
    echo "  1. Go to chrome://extensions/"
    echo "  2. Enable Developer mode"
    echo "  3. Click 'Load unpacked' or 'Reload' if already loaded"
    echo "  4. Select this directory: $(pwd)"
else
    echo "⚠️  Missing files need to be restored:"
    for file in "${missing_files[@]}"; do
        echo "  - $file"
    done
fi

echo ""
echo "🔧 Quick syntax check..."

# Check JSON syntax
if command -v python3 >/dev/null 2>&1; then
    if python3 -c "import json; json.load(open('manifest.json'))" 2>/dev/null; then
        echo "✅ manifest.json syntax is valid"
    else
        echo "❌ manifest.json has syntax errors"
    fi
else
    echo "⚠️  Python3 not available for JSON validation"
fi

echo ""
echo "✨ File check complete!"
