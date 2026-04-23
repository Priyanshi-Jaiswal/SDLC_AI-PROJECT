import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Pipe({
  name: 'safeHtml'
})
export class SafeHtmlPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(html: string) {
    // This tells Angular: "Trust this HTML, even if it has blob: URLs"
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}
