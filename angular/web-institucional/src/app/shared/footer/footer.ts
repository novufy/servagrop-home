import { Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { AnchorLink } from '../anchor-link/anchor-link';

@Component({
  imports: [AnchorLink, TranslocoPipe],
  selector: 'app-footer',
  styleUrl: './footer.css',
  templateUrl: './footer.html',
})
export class Footer {}
