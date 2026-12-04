import SafariServices

// Blinders does all of its work in the web extension. Safari still wants a
// native handler, so this one answers and gets out of the way.
class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        context.completeRequest(returningItems: [], completionHandler: nil)
    }
}
