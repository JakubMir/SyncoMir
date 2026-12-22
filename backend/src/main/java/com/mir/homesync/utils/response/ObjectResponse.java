package com.mir.homesync.utils.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.function.Function;

@Getter
@AllArgsConstructor
public class ObjectResponse<T> {

    T data;

    static public <I, T> ObjectResponse<T> of(I obj, Function<I, T> mapper) {
        return new ObjectResponse<>(mapper.apply(obj), 1);
    }

    static public <T extends ResponseDto> ObjectResponse<T> of(T obj) {
        return new ObjectResponse<>(obj, 1);
    }

    int version;

}
