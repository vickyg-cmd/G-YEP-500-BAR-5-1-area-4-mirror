import 'package:area_client/main.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  testWidgets('shows the server status and the saved AREAs', (tester) async {
    final fake = MockClient((request) async {
      if (request.url.path == '/ping') {
        return http.Response('{"status":"ok"}', 200);
      }
      return http.Response(
          '[{"everySeconds":2,"message":"drink water","id":1}]', 200);
    });
    await tester.pumpWidget(AreaApp(fake));
    expect(find.text('Server: not checked'), findsOneWidget);

    await tester.tap(find.text('Check'));
    await tester.pumpAndSettle();

    expect(find.text('Server: ok'), findsOneWidget);
    expect(find.text('Every 2 s: drink water'), findsOneWidget);
  });

  testWidgets('says the server is unreachable instead of crashing',
      (tester) async {
    final fake = MockClient((request) async => throw Exception('refused'));
    await tester.pumpWidget(AreaApp(fake));

    await tester.tap(find.text('Check'));
    await tester.pumpAndSettle();

    expect(find.textContaining('Server: unreachable'), findsOneWidget);
  });
}
