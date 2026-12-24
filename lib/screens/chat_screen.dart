      } else {
        String detail = '';
        try {
          final errData = jsonDecode(response.body);
          detail = errData['details'] ?? errData['error'] ?? response.body;
        } catch (_) {
          detail = response.body;
        }
        setState(() {
          _messages.add({
            'role': 'assistant',
            'text': 'خطا (کد: ${response.statusCode})\n$detail',
          });
        });
      }
