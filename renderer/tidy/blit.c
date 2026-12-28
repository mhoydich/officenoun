#include <stdint.h>
#include <math.h>
#include <stddef.h>
#define MIN(a,b) ((a)<(b)?(a):(b))
#define MAX(a,b) ((a)>(b)?(a):(b))
/* a picture, turned and sized, with soft edges. S may be 0, and then it's a plain dark sheet (a shadow) */
void blit(uint8_t* restrict D,int W,int H,const uint8_t* restrict S,int sw,int sh,float cx,float cy,float w,float h,float r,float alpha,float soft){
  if(w<1||h<1||alpha<=0) return;
  float c=cosf(r),s=sinf(r),hw=w*.5f,hh=h*.5f,ex=fabsf(c)*hw+fabsf(s)*hh+soft,ey=fabsf(s)*hw+fabsf(c)*hh+soft;
  int x0=MAX(0,(int)floorf(cx-ex)),x1=MIN(W,(int)ceilf(cx+ex)),y0=MAX(0,(int)floorf(cy-ey)),y1=MIN(H,(int)ceilf(cy+ey)); float sx=sw/w,sy=sh/h,is=1.f/soft;
  for(int y=y0;y<y1;y++){ float dy=y+.5f-cy; uint8_t* d=D+3*((size_t)y*W+x0);
    for(int x=x0;x<x1;x++,d+=3){ float dx=x+.5f-cx,u=c*dx+s*dy,v=-s*dx+c*dy,eu=(hw-fabsf(u))*is+.5f,ev=(hh-fabsf(v))*is+.5f; if(eu<=0||ev<=0) continue;
      float a=MIN(eu,1.f)*MIN(ev,1.f)*alpha;
      if(!S){ for(int k=0;k<3;k++) d[k]=(uint8_t)(d[k]*(1-a)); continue; }
      float px=(u+hw)*sx-.5f,py=(v+hh)*sy-.5f; px=px<0?0:px>sw-1.001f?sw-1.001f:px; py=py<0?0:py>sh-1.001f?sh-1.001f:py; int ix=(int)px,iy=(int)py; float fx=px-ix,fy=py-iy; const uint8_t* p=S+3*((size_t)iy*sw+ix); const uint8_t* q=p+3*sw;
      float A=(1-fx)*(1-fy),B=fx*(1-fy),C=(1-fx)*fy,E=fx*fy;
      for(int k=0;k<3;k++){ float z=p[k]*A+p[k+3]*B+q[k]*C+q[k+3]*E; d[k]=(uint8_t)(d[k]+(z-d[k])*a+.5f); }
    } } }
