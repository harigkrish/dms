package com.dms.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ExtractedFieldDto(
        @NotBlank(message = "Field key is required")
        @Size(max = 150, message = "Field key must be at most 150 characters")
        String key,
        String value,
        Integer pageNumber,
        boolean edited
) {
}
