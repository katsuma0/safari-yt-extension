import SafariServices
import SwiftUI

private let extensionID = "dev.blinders.Blinders.Extension"

@main
struct BlindersApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .windowResizability(.contentSize)
    }
}

struct ContentView: View {
    @State private var enabled: Bool?

    private var status: String {
        switch enabled {
        case .some(true): return "Blinders is on. Open YouTube in Safari and click the toolbar icon to pick what you see."
        case .some(false): return "Blinders is off. Turn it on in Safari's extension settings, then allow it on youtube.com."
        case .none: return "Turn Blinders on in Safari's extension settings, then allow it on youtube.com."
        }
    }

    var body: some View {
        VStack(spacing: 14) {
            Text("Blinders")
                .font(.largeTitle.bold())
            Text("YouTube, minus the bait.")
                .foregroundStyle(.secondary)
            Text(status)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
            Button("Open Safari Extension Settings") {
                SFSafariApplication.showPreferencesForExtension(withIdentifier: extensionID) { _ in }
            }
            .keyboardShortcut(.defaultAction)
            Text("You can quit this app once the extension is on. It only exists to carry the extension.")
                .font(.footnote)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(32)
        .frame(width: 420)
        .onAppear(perform: refresh)
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
            refresh()
        }
    }

    private func refresh() {
        SFSafariExtensionManager.getStateOfSafariExtension(withIdentifier: extensionID) { state, _ in
            DispatchQueue.main.async {
                enabled = state?.isEnabled
            }
        }
    }
}
