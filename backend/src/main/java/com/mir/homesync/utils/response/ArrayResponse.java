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

    // factory method
    static public <I, T> ArrayResponse<T> of(Collection<I> items, Function<I, T> mapper) {
        List<T> responses = items.stream()
                .map(mapper)
                .toList();
        int version = 1; // example of meta information
        return new ArrayResponse<>(responses, responses.size(), version);
    }

    // Here is place for meta information about items:

    int count;

    int version;

}
