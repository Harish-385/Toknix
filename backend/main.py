
import tiktoken

encoder = tiktoken.get_encoding("cl100k_base")

text = input("Enter your text: ")

tokens = encoder.encode(text)

print("Original text:", text)
print("Token IDs:", tokens)
print("Total tokens:", len(tokens))
print("Decoded text:", encoder.decode(tokens))