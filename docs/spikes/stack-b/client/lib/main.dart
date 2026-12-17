import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

void main() => runApp(AreaApp(http.Client()));

/// Talks to the application server. The base address is typed by the user.
class ServerApi {
  ServerApi(this.client);

  final http.Client client;

  Future<String> status(String base) async {
    final r = await client
        .get(Uri.parse('$base/ping'))
        .timeout(const Duration(seconds: 5));
    if (r.statusCode != 200) throw Exception('HTTP ${r.statusCode}');
    return (jsonDecode(r.body) as Map<String, dynamic>)['status'] as String;
  }

  Future<List<String>> areas(String base) async {
    final r = await client
        .get(Uri.parse('$base/areas'))
        .timeout(const Duration(seconds: 5));
    if (r.statusCode != 200) throw Exception('HTTP ${r.statusCode}');
    return (jsonDecode(r.body) as List)
        .map((a) => 'Every ${a['everySeconds']} s: ${a['message']}')
        .toList();
  }
}

class AreaApp extends StatelessWidget {
  const AreaApp(this.httpClient, {super.key});

  final http.Client httpClient;

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'AREA',
        theme: ThemeData(colorSchemeSeed: Colors.indigo, useMaterial3: true),
        home: HomePage(ServerApi(httpClient)),
      );
}

class HomePage extends StatefulWidget {
  const HomePage(this.api, {super.key});

  final ServerApi api;

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  // An Android emulator reaches the computer at 10.0.2.2, not localhost.
  final _address = TextEditingController(
      text: kIsWeb ? 'http://localhost:8081' : 'http://10.0.2.2:8081');
  String _status = 'not checked';
  List<String> _areas = const [];

  Future<void> _check() async {
    final base = _address.text.trim();
    try {
      final status = await widget.api.status(base);
      final areas = await widget.api.areas(base);
      setState(() {
        _status = status;
        _areas = areas;
      });
    } catch (e) {
      setState(() {
        _status = 'unreachable ($e)';
        _areas = const [];
      });
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('AREA')),
        body: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                controller: _address,
                decoration: const InputDecoration(labelText: 'Server address'),
              ),
              const SizedBox(height: 8),
              FilledButton(onPressed: _check, child: const Text('Check')),
              const SizedBox(height: 16),
              Text('Server: $_status'),
              const SizedBox(height: 16),
              const Text('Saved AREAs'),
              Expanded(
                child: ListView(
                  children: [for (final a in _areas) ListTile(title: Text(a))],
                ),
              ),
            ],
          ),
        ),
      );
}
