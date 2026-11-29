package com.muv.backend.dto;

import java.util.List;

public record FreightHistoryResponse(
        String id,
        String modality,
        String origin,
        String destination,
        String displayDate,
        String month,
        String agreedValue,
        String status,
        boolean podeDesignar,
        boolean podeAcompanharExecucao,
        RequestDetails request,
        AssignmentDetails assignment,
        List<ProposalDetails> proposals,
        List<TimelineEvent> timeline) {

    public record RequestDetails(
            String openedAt,
            String requestedBy,
            String summary,
            String originAddress,
            String destinationAddress,
            String departureDate,
            String departureTime,
            String preservedConditions) {
    }

    public record AssignmentDetails(
            String driver,
            String vehicle,
            String plate) {
    }

    public record ProposalDetails(
            String id,
            String provider,
            String amount,
            String status) {
    }

    public record TimelineEvent(
            String date,
            String time,
            String title,
            String description) {
    }
}
