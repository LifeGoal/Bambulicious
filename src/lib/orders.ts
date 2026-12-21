export function formatFinancialStatus(status: string | null): string {
    switch (status) {
        case "PAID":
            return "Betald";
        case "PENDING":
            return "Väntar på betalning";
        case "AUTHORIZED":
            return "Reserverad";
        case "PARTIALLY_PAID":
            return "Delvis betald";
        case "REFUNDED":
            return "Återbetald";
        case "PARTIALLY_REFUNDED":
            return "Delvis återbetald";
        case "VOIDED":
            return "Makulerad";
        default:
            return status ?? "Okänd";
    }
}

export function formatFulfillmentStatus(status: string | null, cancelledAt?: string | null): string {
    if (cancelledAt) return "Avbruten";
    switch (status) {
        case "FULFILLED":
            return "Skickad";
        case "UNFULFILLED":
            return "Behandlas";
        case "IN_PROGRESS":
            return "Packas";
        case "PARTIALLY_FULFILLED":
            return "Delvis skickad";
        case "ON_HOLD":
            return "Pausad";
        case "RESTOCKED":
            return "Returnerad";
        default:
            return status ?? "Behandlas";
    }
}