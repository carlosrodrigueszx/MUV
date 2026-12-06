package com.muv.backend.execucao;

import java.util.List;

public record PaginaFretesOperacionais(List<FreteOperacionalDto> itens, String proximoCursor) {}
