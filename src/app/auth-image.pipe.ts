// src/app/auth-image.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Pipe({
  name: 'authImage'
})
export class AuthImagePipe implements PipeTransform {

  constructor(private http: HttpClient, private sanitizer: DomSanitizer) {}

  transform(src: string): Observable<SafeUrl> {
    // If src is empty or already a data URL, return it as-is
    if (!src || src.startsWith('data:image')) {
      return of(src);
    }

    // Use HttpClient to fetch the image. 
    // This triggers your AuthInterceptor, which adds the Bearer Token.
    return this.http.get(src, { responseType: 'blob' }).pipe(
      map(blob => {
        // Create a secure URL for the image data
        const objectUrl = URL.createObjectURL(blob);
        return this.sanitizer.bypassSecurityTrustUrl(objectUrl);
      }),
      catchError(err => {
        console.error('Error fetching secure image:', err);
        // Return a placeholder or empty string on error
        return of('assets/images/placeholder.png'); 
      })
    );
  }
}