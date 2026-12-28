import SwiftUI
import WidgetKit

struct HabitStatusGlyph: View {
    let status: CompletionStatus
    let color: Color
    var size: CGFloat = 36

    var body: some View {
        ZStack {
            switch status {
            case .none:
                Circle()
                    .strokeBorder(Color.secondary.opacity(0.32), lineWidth: max(1.5, size * 0.065))

            case .rescue:
                Circle()
                    .strokeBorder(color, lineWidth: max(1.5, size * 0.065))
                Circle()
                    .trim(from: 0, to: 0.5)
                    .fill(color.opacity(0.88))
                    .rotationEffect(.degrees(90))
                    .padding(max(2, size * 0.11))

            case .full:
                Circle()
                    .fill(color)
                if size >= 16 {
                    Image(systemName: "checkmark")
                        .font(.system(size: size * 0.42, weight: .bold))
                        .foregroundStyle(.white)
                }
            }
        }
        .frame(width: size, height: size)
        .widgetAccentable()
    }
}

struct PaletteOption: Identifiable {
    let name: String
    let hex: String
    var id: String { hex }
}

extension Color {
    static let quietPalette: [PaletteOption] = [
        PaletteOption(name: "Salvia", hex: "#4F8A6E"),
        PaletteOption(name: "Terracota", hex: "#D96B43"),
        PaletteOption(name: "Índigo", hex: "#4F63D2"),
        PaletteOption(name: "Ámbar", hex: "#D99B26"),
        PaletteOption(name: "Ciruela", hex: "#9B59B6"),
        PaletteOption(name: "Grafito", hex: "#52525B")
    ]

    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var value: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&value)
        let r = Double((value >> 16) & 0xFF) / 255.0
        let g = Double((value >> 8) & 0xFF) / 255.0
        let b = Double(value & 0xFF) / 255.0
        self.init(red: r, green: g, blue: b)
    }
}
