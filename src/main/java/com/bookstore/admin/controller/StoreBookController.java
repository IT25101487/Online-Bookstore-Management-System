package com.bookstore.admin.controller;

import com.bookstore.admin.model.Book;
import com.bookstore.admin.repository.BookRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin("*")
@RestController
@RequestMapping("/api/store/books")
public class StoreBookController {

    @Autowired
    private BookRepository bookRepository;

    @GetMapping
    public List<Book> getAllBooks() {
        return bookRepository.findAll();
    }

    @GetMapping("/search")
    public List<Book> searchBooks(@RequestParam String query) {
        List<Book> byTitle = bookRepository.findByTitleContainingIgnoreCase(query);
        List<Book> byAuthor = bookRepository.findByAuthorContainingIgnoreCase(query);
        byTitle.removeAll(byAuthor);
        byTitle.addAll(byAuthor);
        return byTitle; // Unique mix of title and author search
    }

    @GetMapping("/{id}")
    public Book getBookDetails(@PathVariable Long id) {
        return bookRepository.findById(id).orElse(null);
    }
}

