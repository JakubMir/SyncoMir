package com.mir.homesync.utils.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Collection;
import java.util.List;
import java.util.function.Function;

@Getter
@AllArgsConstructor
public class ArrayResponse<T> {

    List<T> data;

    static public <I, T> ArrayResponse<T> of(Collection<I> items, Function<I, T> mapper) {
        List<T> responses = items.stream()
                .map(mapper)
                .toList();
        return new ArrayResponse<>(responses, responses.size(), 1);
    }

    int count;

    int version;

}
