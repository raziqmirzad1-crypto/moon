#!/bin/bash
set -e
if [ ! -d "/tmp/flutter" ]; then
  git clone https://github.com/flutter/flutter.git -b stable --depth 1 /tmp/flutter
fi
export PATH="/tmp/flutter/bin:$PATH"
flutter config --no-analytics || true
if [ ! -f "pubspec.yaml" ]; then
  flutter create . --platforms=web --project-name moon
fi
flutter pub get
flutter run -d web-server --web-port=3000 --web-hostname=0.0.0.0
