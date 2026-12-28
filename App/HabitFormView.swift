import SwiftData
import SwiftUI
import WidgetKit

struct HabitFormView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context

    var habitToEdit: Habit? = nil
    let nextSortOrder: Int

    @State private var title: String = ""
    @State private var microTitle: String = ""
    @State private var symbolName: String = "book.fill"
    @State private var colorHex: String = Color.quietPalette[0].hex
    @State private var weeklyGoalDays: Int = 7
    @State private var reminderEnabled: Bool = false
    @State private var reminderTime: Date = {
        var comps = DateComponents()
        comps.hour = 20
        comps.minute = 30
        return Calendar.current.date(from: comps) ?? .now
    }()

    private let symbols: [String] = [
        "book.fill", "drop.fill", "figure.walk", "brain.head.profile",
        "dumbbell.fill", "bed.double.fill", "pills.fill", "pencil",
        "leaf.fill", "cup.and.saucer.fill", "sun.max.fill", "moon.stars.fill",
        "heart.fill", "music.note", "laptopcomputer", "sparkles"
    ]

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Nombre del hábito (ej. Leer 20 min)", text: $title)
                    TextField("Versión micro de rescate (ej. Leer 2 páginas)", text: $microTitle)
                } header: {
                    Text("Microhábito y rescate")
                } footer: {
                    Text("En días difíciles podrás pulsar ½ para cumplir la versión mínima y mantener tu racha activa.")
                }

                Section {
                    Picker("Meta semanal", selection: $weeklyGoalDays) {
                        Text("7 días / semana (Diario)").tag(7)
                        Text("6 días / semana (1 día libre)").tag(6)
                        Text("5 días / semana (2 días libres)").tag(5)
                    }
                } header: {
                    Text("Racha sin culpa")
                } footer: {
                    let rest = 7 - weeklyGoalDays
                    Text(rest == 0
                        ? "La racha requiere completar el hábito o su rescate todos los días."
                        : "Permite hasta \(rest) \(rest == 1 ? "día" : "días") de descanso por semana sin romper la racha.")
                }

                Section("Icono") {
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 4), spacing: 12) {
                        ForEach(symbols, id: \.self) { symbol in
                            let isSelected = symbolName == symbol
                            let accent = Color(hex: colorHex)
                            Button {
                                symbolName = symbol
                            } label: {
                                Image(systemName: symbol)
                                    .font(.title3)
                                    .frame(width: 44, height: 44)
                                    .background(isSelected ? accent.opacity(0.2) : Color.secondary.opacity(0.08))
                                    .foregroundStyle(isSelected ? accent : .primary)
                                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.vertical, 4)
                }

                Section("Color") {
                    HStack(spacing: 14) {
                        ForEach(Color.quietPalette) { option in
                            Button {
                                colorHex = option.hex
                            } label: {
                                Circle()
                                    .fill(Color(hex: option.hex))
                                    .frame(width: 32, height: 32)
                                    .overlay {
                                        if colorHex == option.hex {
                                            Circle()
                                                .strokeBorder(Color.primary, lineWidth: 2.5)
                                                .padding(-4)
                                        }
                                    }
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel(option.name)
                        }
                    }
                    .padding(.vertical, 6)
                }

                Section("Recordatorio suave") {
                    Toggle("Recordatorio diario", isOn: $reminderEnabled)
                    if reminderEnabled {
                        DatePicker("Hora", selection: $reminderTime, displayedComponents: .hourAndMinute)
                    }
                }
            }
            .navigationTitle(habitToEdit == nil ? "Nuevo microhábito" : "Editar microhábito")
            .navigationBarTitleDisplayMode(.inline)
            .onAppear(perform: loadExistingHabit)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancelar") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Guardar", action: saveHabit)
                        .disabled(title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }

    private func loadExistingHabit() {
        guard let habit = habitToEdit else { return }
        title = habit.title
        microTitle = habit.microTitle
        symbolName = habit.symbolName
        colorHex = habit.colorHex
        weeklyGoalDays = habit.weeklyGoalDays
        reminderEnabled = habit.reminderEnabled

        var comps = DateComponents()
        comps.hour = habit.reminderHour
        comps.minute = habit.reminderMinute
        if let date = Calendar.current.date(from: comps) {
            reminderTime = date
        }
    }

    private func saveHabit() {
        let cleanTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanMicro = microTitle.trimmingCharacters(in: .whitespacesAndNewlines)
        let comps = Calendar.current.dateComponents([.hour, .minute], from: reminderTime)
        let hour = comps.hour ?? 20
        let minute = comps.minute ?? 30

        let targetHabit: Habit
        if let existing = habitToEdit {
            existing.title = cleanTitle
            existing.microTitle = cleanMicro
            existing.symbolName = symbolName
            existing.colorHex = colorHex
            existing.weeklyGoalDays = weeklyGoalDays
            existing.reminderEnabled = reminderEnabled
            existing.reminderHour = hour
            existing.reminderMinute = minute
            targetHabit = existing
        } else {
            let created = Habit(
                title: cleanTitle,
                microTitle: cleanMicro,
                symbolName: symbolName,
                colorHex: colorHex,
                weeklyGoalDays: weeklyGoalDays,
                reminderEnabled: reminderEnabled,
                reminderHour: hour,
                reminderMinute: minute,
                sortOrder: nextSortOrder
            )
            context.insert(created)
            targetHabit = created
        }

        try? context.save()
        NotificationManager.syncReminder(for: targetHabit)
        WidgetCenter.shared.reloadAllTimelines()
        dismiss()
    }
}
