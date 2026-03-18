package com.mir.homesync.utils.helpers;

import java.util.Collection;
import java.util.function.Supplier;

public class ValidationUtils{

    private ValidationUtils() {}

    public static void requireSameSize(Collection<?> col1, Collection<?> col2, Supplier<? extends RuntimeException> exceptionSupplier) {
        if (col1.size() != col2.size()) {
            throw exceptionSupplier.get();
        }
    }
}
