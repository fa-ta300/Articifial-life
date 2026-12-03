const canvas = document.getElementById('simCanvas');
const ctx = canvas.getContext('2d');

const MAP_WIDTH = 1300;
const MAP_HEIGHT = 1500;
canvas.width = MAP_WIDTH;
canvas.height = MAP_HEIGHT;

let listaEntidades = [];

class SpatialGrid {
  constructor(width, height, cellSize = 100) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
    this.cols = Math.ceil(width / cellSize);
    this.rows = Math.ceil(height / cellSize);
    this.cells = new Map();
  }

  clear() {
    this.cells.clear();
  }

  insert(entidad) {
    if (!entidad.viva) return;
    const cellKey = this.getCellKey(entidad.x, entidad.y);
    if (!this.cells.has(cellKey)) {
      this.cells.set(cellKey, []);
    }
    this.cells.get(cellKey).push(entidad);
  }

  getCellKey(x, y) {
    const col = Math.floor(Math.max(0, Math.min(this.width - 1, x)) / this.cellSize);
    const row = Math.floor(Math.max(0, Math.min(this.height - 1, y)) / this.cellSize);
    return `${col},${row}`;
  }

  getNeighbors(x, y, radius) {
    const vecinos = [];
    const startCol = Math.floor(Math.max(0, x - radius) / this.cellSize);
    const endCol = Math.floor(Math.min(this.width - 1, x + radius) / this.cellSize);
    const startRow = Math.floor(Math.max(0, y - radius) / this.cellSize);
    const endRow = Math.floor(Math.min(this.height - 1, y + radius) / this.cellSize);

    for (let col = startCol; col <= endCol; col++) {
      for (let row = startRow; row <= endRow; row++) {
        const cellKey = `${col},${row}`;
        const entitiesInCell = this.cells.get(cellKey);
        if (entitiesInCell) {
          vecinos.push(...entitiesInCell);
        }
      }
    }
    return vecinos;
  }
  dibujar(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'; // Color blanco muy suave y semitransparente
    ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';   // Color para el texto de las celdas
    ctx.font = '10px Arial';

    for (let col = 0; col < this.cols; col++) {
      let x = col * this.cellSize;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }

    for (let row = 0; row < this.rows; row++) {
      let y = row * this.cellSize;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }


        for (let col = 0; col < this.cols; col++) {
      for (let row = 0; row < this.rows; row++) {
        ctx.fillText(`${col},${row}`, col * this.cellSize + 5, row * this.cellSize + 12);
      }
    }

    ctx.restore();
  }
}

const grid = new SpatialGrid(MAP_WIDTH, MAP_HEIGHT, 100);
function intersectaRayoCirculo(ox, oy, dirX, dirY, cx, cy, radio) {
  const dx = cx - ox;
  const dy = cy - oy;
  const t = dx * dirX + dy * dirY;
  if (t < 0) return null;

  const d2 = (dx * dx + dy * dy) - (t * t);
  const r2 = radio * radio;
  if (d2 > r2) return null;

  const dt = Math.sqrt(r2 - d2);
  const distImpacto = t - dt;

  return distImpacto >= 0 ? distImpacto : null;
}

class agente{
  constructor(x,y,tipo=null,brain=null,code=null,is=false,gen=null,hidde=null,radio=null,color=null){
    this.x = x
    this.y = y
    if (color !== null) {
      let mutacionColor = (Math.random() * 0.2) - 0.1; 
      this.colorGen = Math.max(-1, Math.min(1, color + mutacionColor)); 
    } else {
      this.colorGen = Math.random() * 2 - 1; 
    }
    this.numInput = 21;
    this.maxHidden = 8;
    this.minHidden = 1;
    this.numHidde = hidde ? hidde : Math.floor(Math.random() * (this.maxHidden - this.minHidden + 1)) + this.minHidden;
    this.numOutput = 3;
    
    this.brain = brain?brain: this.crearPesos()
    
    this.vx = 0
    this.vy = 0
    this.radioAdulto = radio?radio:12;          // Tamaño final fijo de adulto

    this.angulo = Math.random() * Math.PI * 2
    this.almacen = this.radioAdulto * (230 / 12);
    
    this.energia = 100;
    this.tipo = tipo
    this.viva = true;
    this.gen = gen?gen:1;
    this.hijos = 0;
    this.code = code?code:crypto.randomUUID()
    
    this.estado = "bebe";        
    this.progresoCrecimiento = 0.0;
    this.radio = this.radioAdulto * 0.4; 

    if(is) this.gen++;
    if(this.gen>14) {this.code = crypto.randomUUID();this.gen = 1;}
    
    if(!tipo){
      let a = Math.random()
      if(a<0.4) this.tipo = 3;
      else if(a>0.4 && a<0.6) this.tipo = 4;
      else this.tipo = 5;
    }
    
  }
  interacciones() {
  const entidadesCercanas = grid.getNeighbors(this.x, this.y, this.radio * 2);

  const esHerbivoro = (this.tipo >= 3 && this.tipo < 4);
  const esCarnivoro = (this.tipo >= 4 && this.tipo < 5);
  const esOmnivoro  = (this.tipo >= 5 && this.tipo <= 6);
  entidadesCercanas.forEach((otra) => {
    if (otra === this || !otra.viva) return;
  
    const dx = otra.x - this.x;
    const dy = otra.y - this.y;
    const dist = Math.hypot(dx, dy);
    const radioObjetivo = otra.radio || 8;
    const minDist = this.radio + radioObjetivo;
  
    if (dist < minDist && dist > 0) {
      const solapamiento = (minDist - dist) * 0.5; // Reparten la diferencia a la mitad
      const nx = (dx / dist) * solapamiento;
      const ny = (dy / dist) * solapamiento;
  
      this.x -= nx;
      this.y -= ny;
      otra.x += nx;
      otra.y += ny;
    }
  
  });

  entidadesCercanas.forEach((otra) => {
    if (otra === this || !otra.viva) return;

    const dist = Math.hypot(otra.x - this.x, otra.y - this.y);
    const radioObjetivo = otra.radio || 8;

    if (dist <= this.radio + radioObjetivo) {
      
      if (otra instanceof recurso) {
        const eficiencia = esOmnivoro ? 0.55: 1.0;

        const comePlanta  = (otra.tipo === 2) && (esHerbivoro || esOmnivoro);
        const comeCadaver = (otra.tipo === 7) && (esCarnivoro || esOmnivoro);
        const comeHuevo   = (otra.tipo === 5) && (esCarnivoro || esOmnivoro);

        if (comePlanta || comeCadaver || comeHuevo) {
          if(otra.tipo!=5){
          this.energia = Math.min(this.almacen, this.energia + otra.energia * eficiencia);
          otra.viva = false;
          }
          else{
            if(otra.codePadre===this.code) return;
            else{
              this.energia = Math.min(this.almacen, this.energia + otra.energia * eficiencia);
              otra.viva = false;
            }
          }
        }
      }

      else if (otra instanceof agente) {
        if (this.code === otra.code) return;

        const dx = otra.x - this.x;
        const dy = otra.y - this.y;
        const anguloObjetivo = Math.atan2(dy, dx);

        let diffAngulo = Math.abs(this.angulo - anguloObjetivo);
        if (diffAngulo > Math.PI) diffAngulo = Math.PI * 2 - diffAngulo;

        const maxAnguloAtaque = (145 * Math.PI / 180) / 2; // ~1.265 rad

        if (diffAngulo < maxAnguloAtaque) {
          let danioPorFrame = 0;

          if (esHerbivoro) danioPorFrame = 26 / 60;  // 8/s
          if (esOmnivoro)  danioPorFrame = 45 / 60;  // 14/s
          if (esCarnivoro) danioPorFrame = 100/60 // 100/s

          otra.energia -= danioPorFrame;

          this.energia = Math.min(this.almacen, this.energia + (danioPorFrame * 0.2));
        }
      }

    }
  });
}


  crearPesos(){
    let w1 = Array.from({length:this.numInput},()=>
      Array.from({length:this.numHidde},()=>Math.random()*2-1)
    )
    let w2 = Array.from({length:this.numHidde},()=>
      Array.from({length:this.numOutput},()=>Math.random()*2-1)
    )
    
    let b1 = Array.from({length:this.numHidde},() => Math.random()*2-1)
    let b2 = Array.from({length:this.numOutput},() => Math.random()*2-1)
    
    return {w1:w1,w2:w2,b1:b1,b2:b2}
  }
  raycasting(ctx) { 
  const numRay = 10;
  const vision = 145 * (Math.PI / 180);
  const rango = 190;
  let entradas = [];

  const entidadesCercanas = grid.getNeighbors(this.x, this.y, rango);

  const anguloInicial = this.angulo - vision / 2;
  const pasoAngular = vision / (numRay - 1);

  for (let i = 0; i < numRay; i++) {
    const anguloRayo = anguloInicial + i * pasoAngular;
    const dirX = Math.cos(anguloRayo);
    const dirY = Math.sin(anguloRayo);

    let menorDistancia = rango;
    let elementoEnc = 0;

    for (let j = 0; j < entidadesCercanas.length; j++) {
      const otra = entidadesCercanas[j];
      if (otra === this || !otra.viva) continue;

      const radioObjetivo = otra.radio || 8;
      const distHit = intersectaRayoCirculo(this.x, this.y, dirX, dirY, otra.x, otra.y, radioObjetivo);

      if (distHit !== null && distHit < menorDistancia) {
        menorDistancia = distHit;

        if (otra instanceof recurso) {
          if (otra.tipo === 2) elementoEnc = 0.25;      // Planta
          else if (otra.tipo === 7) elementoEnc = 0.6;  // Cadáver
          else if (otra.tipo === 5) elementoEnc = 0.4;  // Huevo
        } else if (otra instanceof agente) {
          elementoEnc = otra.colorGen;
        }
      }
    }

    let distPared = rango;
    if (dirX > 0) distPared = Math.min(distPared, (MAP_WIDTH - this.x) / dirX);
    else if (dirX < 0) distPared = Math.min(distPared, -this.x / dirX);

    if (dirY > 0) distPared = Math.min(distPared, (MAP_HEIGHT - this.y) / dirY);
    else if (dirY < 0) distPared = Math.min(distPared, -this.y / dirY);

    if (distPared < menorDistancia) {
      menorDistancia = distPared;
      elementoEnc = -1.0; // Pared
    }

    if (typeof agenteSeleccionado !== "undefined" && this === agenteSeleccionado && ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + dirX * menorDistancia, this.y + dirY * menorDistancia);
      
      if (menorDistancia < rango) {
        if (elementoEnc === -1.0) {
          ctx.strokeStyle = "rgba(231, 76, 60, 0.6)"; // Rojo para pared
          ctx.lineWidth = 1.8;
        } else {
          ctx.strokeStyle = "rgba(241, 196, 15, 0.5)"; // Amarillo/Naranja para entidades
          ctx.lineWidth = 1.5;
        }
      } else {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.4)"; // Blanco translúcido
        ctx.lineWidth = 1;
      }
      
      ctx.stroke();
      ctx.restore();
    }

    entradas.push(1 - Math.min(menorDistancia, rango) / rango, elementoEnc);
  }

  return entradas;  
}




  redNeuronal(entradas){
    let {w1,w2,b1,b2} = this.brain;

    let hidde = new Array(this.numHidde).fill(0);
    entradas.forEach((entrada,i)=>{
      hidde.forEach((_, j) => {
        hidde[j] += entrada * w1[i][j];
      });
    })
    hidde.forEach((_,j)=>{
      hidde[j] = Math.tanh(hidde[j]+b1[j])
    })
    let output = new Array(this.numOutput).fill(0)

    hidde.forEach((_,j)=>{
      output.forEach((_,k)=>{
        output[k] += hidde[j]*w2[j][k]
      })
    })
    output.forEach((_,i)=>{
      output[i] = Math.tanh(output[i]+b2[i])
    })
    this.lastEntradas = entradas;
    this.lastHidden = hidde;
    this.lastOutput = output;
    return {
      vy:output[0],
      giro:output[1],
      poner:output[2]
    }
  }
  actualizar(ctx){
    this.interacciones();
    //declarar entradas/salidas
    let entradas = this.raycasting(ctx);
    let energiaNormalizada = (this.energia / this.almacen) * 2 - 1;
    entradas.push(energiaNormalizada);

    let salidas = this.redNeuronal(entradas)
    
    //movimiento
    this.angulo += salidas.giro*0.05;
    
    let velMax = 3;
    let fA = salidas.vy * velMax;
    
    this.vx = Math.cos(this.angulo)*fA;
    this.vy = Math.sin(this.angulo)*fA;

    this.y+=this.vy;
    this.x+= this.vx;
    
    //choque de pared
    if (this.x < this.radio) {
      this.x = this.radio;
      this.vx = 0; 
    }
    if (this.x > 1300 - this.radio) {
      this.x = 1300 - this.radio;
      this.vx = 0;
    }
    
    if (this.y < this.radio) {
      this.y = this.radio;
      this.vy = 0;
    }
    if (this.y > 1500 - this.radio) {
      this.y = 1500 - this.radio;
      this.vy = 0;
    }

    // gasto energetico
    const costoBasal = 0.005*(this.radio*0.1);
    const costoCerebro = this.numHidde * 0.001; 
    const costoVelocidad = (this.vx * this.vx + this.vy * this.vy) * 0.003; 
    let onm = 0
    if(this.tipo>5&&this.tipo<=6) onm = 0.07;
    
    this.energia -= (costoBasal + costoCerebro + costoVelocidad+onm);
    
    //muerte
    if (this.energia <= 0) {
      this.viva = false;
      listaEntidades.push(new recurso( this.x,this.y,7))
    }
    const costoHuevo = this.almacen*0.47
    const energiaMR = costoHuevo+30
    //reproduccion
    if(salidas.poner>0.5&&this.energia>=energiaMR&& this.estado === "adulto") {
      let huevo = new recurso(this.x-13,this.y-10,5,this.brain,this.tipo,this.code,this.gen,this.numHidde,this.radio,this.colorGen)
      listaEntidades.push(huevo)
      this.energia-=costoHuevo;
      this.hijos++;
    }
    //crescimiento
    if (this.estado === "bebe") {
      this.progresoCrecimiento += 0.0005;
      let factorEscala = 0.4 + (this.progresoCrecimiento * 0.6);
      this.radio = this.radioAdulto * factorEscala;
      
      if (this.progresoCrecimiento >= 1.0) {
        this.estado = "adulto";
        this.radio = this.radioAdulto;
      }
    }
    
    this.dibujar(ctx)
  }
  dibujar(ctx) {
    let hue = ((this.colorGen + 1) / 2) * 360;
    let color = `hsl(${hue}, 85%, 50%)`;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angulo);

    let factorEscala = this.estado === "bebe" ? (0.4 + this.progresoCrecimiento * 0.6) : 1.0;
    ctx.scale(factorEscala, factorEscala); 

    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(this.radioAdulto * 1.6, 0); // Punta delantera
    
    ctx.lineTo(this.radioAdulto * 0.4, this.radioAdulto * 0.9);   // Alerón delantero
    ctx.lineTo(this.radioAdulto * 0.2, this.radioAdulto * 1.1);   // Espina exterior
    ctx.lineTo(-this.radioAdulto * 0.1, this.radioAdulto * 0.8);  // Hendidura lateral
    ctx.lineTo(-this.radioAdulto * 1.3, this.radioAdulto * 0.2);  // Cola trasera superior
    
    ctx.lineTo(-this.radioAdulto * 0.9, 0);                       // Centro de la cola (muesca)
    
    ctx.lineTo(-this.radioAdulto * 1.3, -this.radioAdulto * 0.2); // Cola trasera inferior
    ctx.lineTo(-this.radioAdulto * 0.1, -this.radioAdulto * 0.8); // Hendidura lateral
    ctx.lineTo(this.radioAdulto * 0.2, -this.radioAdulto * 1.1);  // Espina exterior
    ctx.lineTo(this.radioAdulto * 0.4, -this.radioAdulto * 0.9);  // Alerón delantero
    
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(0, 0, 0, 0.25)"; 
    ctx.beginPath();
    ctx.moveTo(this.radioAdulto * 0.3, 0);                  // Punta delantera del núcleo
    ctx.lineTo(-this.radioAdulto * 0.1, this.radioAdulto * 0.4);  // Lateral izquierdo
    ctx.lineTo(-this.radioAdulto * 0.5, 0);                  // Punta trasera
    ctx.lineTo(-this.radioAdulto * 0.1, -this.radioAdulto * 0.4); // Lateral derecho
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    let ojoX = this.radioAdulto * 0.5;
    let ojoY = this.radioAdulto * 0.45;
    let tamOjo = this.radioAdulto * 0.3;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ojoX - tamOjo/2, ojoY - tamOjo/2, tamOjo, tamOjo);
    ctx.strokeRect(ojoX - tamOjo/2, ojoY - tamOjo/2, tamOjo, tamOjo);
    ctx.fillStyle = "#000000";
    ctx.fillRect(ojoX, ojoY - tamOjo/4, tamOjo/2, tamOjo/2);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ojoX - tamOjo/2, -ojoY - tamOjo/2, tamOjo, tamOjo);
    ctx.strokeRect(ojoX - tamOjo/2, -ojoY - tamOjo/2, tamOjo, tamOjo);
    ctx.fillStyle = "#000000";
    ctx.fillRect(ojoX, -ojoY - tamOjo/4, tamOjo/2, tamOjo/2);

    if (this === agenteSeleccionado) {
        ctx.restore(); 
        ctx.save();
        ctx.translate(this.x, this.y);
        
        let tamañoCaja = this.radio * 3.5; 
        ctx.strokeStyle = "#00ffff";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-tamañoCaja / 2, -tamañoCaja / 2, tamañoCaja, tamañoCaja);
    }

    ctx.restore();
}





    
}

class recurso{
  constructor(x,y,tipo=2,adnPadre=null,tipoPadre = null,codePadre=null,genpadre=null,hiddeP=null,radioP=null,color=null){
    this.tipo = tipo;
    this.x = x
    this.radio = 8;
    this.y = y
    this.viva = true;
    this.energia = 50;
    if(tipo === 7){
      this.energia = 70;
    }
    if(tipo===5){
      this.codePadre = codePadre
      this.eclosion = 300;
      this.energia = 28;
      this.genpadre = genpadre
      this.adnPadre = adnPadre
      this.tipoPadre = tipoPadre
      this.hidde = hiddeP
      this.radioP = radioP
      this.c = color
    }
  }
  mutar(pesosPadre = this.adnPadre, tasaMutacion = 0.10, fuerzaMutacion = 0.05, numHidde = this.hidde) {
    const alterarValor = (valor) => {
      if (Math.random() < tasaMutacion) {
        const cambio = (Math.random() * 2 - 1) * fuerzaMutacion;
        return Math.max(-1.0, Math.min(1.0, valor + cambio));
      }
      return valor;
    };
  
    let nuevosW1 = pesosPadre.w1.map(fila => fila.map(peso => alterarValor(peso)));
    let nuevosW2 = pesosPadre.w2.map(fila => fila.map(peso => alterarValor(peso)));
    let nuevosB1 = pesosPadre.b1.map(sesgo => alterarValor(sesgo));
    let nuevosB2 = pesosPadre.b2.map(sesgo => alterarValor(sesgo));
  
    let nuevoNumHidde = numHidde;
    const probCambioNeurona = 0.10;
    const MAX_HIDDEN = 12;
    const MIN_HIDDEN = 1;
  
    if (Math.random() < probCambioNeurona) {
      const aumentar = Math.random() < 0.7;
  
      if (aumentar && nuevoNumHidde < MAX_HIDDEN) {
        nuevosW1.forEach(filaEntrada => {
          filaEntrada.push((Math.random() * 2 - 1) * 0.1); 
        });
  
        nuevosB1.push(0);
  
        const numSalidas = nuevosB2.length;
        nuevosW2.push(
          Array.from({ length: numSalidas }, () => (Math.random() * 2 - 1) * 0.1)
        );
  
        nuevoNumHidde++;
      } 
      else if (!aumentar && nuevoNumHidde > MIN_HIDDEN) {
        nuevosW1.forEach(filaEntrada => {
          filaEntrada.pop();
        });
  
        nuevosB1.pop();
  
        nuevosW2.pop();
  
        nuevoNumHidde--;
      }
    }
  
    return {
      w1: nuevosW1,
      w2: nuevosW2,
      b1: nuevosB1,
      b2: nuevosB2,
      numHidde: nuevoNumHidde
    };
  }

  mTipe(valor, fuerzaMutacion = 0.10){
    const cambio = (Math.random() * 2 - 1) * fuerzaMutacion;
    
    let nuevoValor = valor + cambio;
    if(valor === this.tipoPadre){
    if(nuevoValor<3) nuevoValor = 3;
    if(nuevoValor>6) nuevoValor = 6;
    }
    return nuevoValor;
  }
  
  actualizar(ctx){
    if(!this.viva) return;
    if (this.tipo === 2 && Math.random() < 0.0020) { // ~0.15% de probabilidad por frame
      const MAX_PLANTAS = 170;
      const plantasActuales = listaEntidades.filter(e => e.viva && e instanceof recurso && e.tipo === 2).length;
  
      if (plantasActuales < MAX_PLANTAS) {
        const angulo = Math.random() * Math.PI * 2;
        const distancia = 30 + Math.random() * 80;
  
        let nuevaX = this.x + Math.cos(angulo) * distancia;
        let nuevaY = this.y + Math.sin(angulo) * distancia;
  
        nuevaX = Math.max(20, Math.min(MAP_WIDTH - 20, nuevaX));
        nuevaY = Math.max(20, Math.min(MAP_HEIGHT - 20, nuevaY));
  
        listaEntidades.push(new recurso(nuevaX, nuevaY, 2));
      }
    }
    if(this.tipo===5) {
      this.eclosion--;
      if(this.eclosion<=0){
        let brainN = this.mutar()
        let tipoN = this.mTipe(this.tipoPadre)
        let radio = this.mTipe(this.radioP)
        this.viva = false
        let hijo = new agente(this.x,this.y,tipoN,brainN,this.codePadre,true,this.genpadre,brainN.numHidde,radio,this.c)
        listaEntidades.push(hijo)
      }
    }
    this.dibujar(ctx)
  }
    dibujar(ctx) {
    if (!this.viva) return;

    ctx.save();
    ctx.beginPath();

    if (this.tipo === 2) { 
      ctx.arc(this.x, this.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#2ecc71"; 
      ctx.fill();
      
    } else if (this.tipo === 7) { 
      ctx.arc(this.x, this.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#9e5e31"; 
      ctx.fill();
      ctx.beginPath();
      ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

    } else if (this.tipo === 5) { 
      ctx.arc(this.x, this.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#f39c12"; 
      ctx.fill();
      ctx.strokeStyle = "#d35400";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      const porcentajeTiempo = this.eclosion / 300; 
      const radioAnillo = 6 + (porcentajeTiempo * 8); 
      
      ctx.arc(this.x, this.y, radioAnillo, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(243, 156, 18, ${porcentajeTiempo})`; 
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

}

let canAgente = 40;
let canCar = 5

class TelemetriaPoblacion {
  constructor(canvasId, maxHistorial = 100) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.maxHistorial = maxHistorial; // Puntos máximos visibles en pantalla
    this.historial = []; 
    this.frameCounter = 0;
  }

  registrar(listaEntidades) {
    this.frameCounter++;
    if (this.frameCounter % 60 !== 0) return;

    let herb = 0, carn = 0, omni = 0, plantas = 0;

    for (let i = 0; i < listaEntidades.length; i++) {
      const e = listaEntidades[i];
      if (!e.viva) continue;

      if (e instanceof agente) {
        if (e.tipo >= 3 && e.tipo < 4) herb++;
        else if (e.tipo >= 4 && e.tipo < 5) carn++;
        else if (e.tipo >= 5 && e.tipo <= 6) omni++;
      } else if (e instanceof recurso && e.tipo === 2) {
        plantas++;
      }
    }

    this.historial.push({ herb, carn, omni, plantas });
    if (this.historial.length > this.maxHistorial) {
      this.historial.shift();
    }

    this.dibujar();
  }

  dibujar() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fillRect(0, 0, w, h);

    if (this.historial.length < 2) return;

    let maxVal = 10;
    for (const d of this.historial) {
      maxVal = Math.max(maxVal, d.herb, d.carn, d.omni, d.plantas);
    }

    const pasoX = w / (this.maxHistorial - 1);

    const series = [
      { key: 'plantas', color: '#27ae60' }, 
      { key: 'herb',    color: '#77d0ce' },
      { key: 'omni',    color: '#f39c12' }, 
      { key: 'carn',    color: '#e74c3c' }  
    ];

    series.forEach(serie => {
      ctx.beginPath();
      ctx.strokeStyle = serie.color;
      ctx.lineWidth = 2;

      for (let i = 0; i < this.historial.length; i++) {
        const x = i * pasoX;
        const val = this.historial[i][serie.key];
        const y = h - (val / maxVal) * (h - 20) - 10; // Margen de 10px

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  }
}


function obt(margen = 20) {
  return {
    x: margen + Math.random() * (MAP_WIDTH - margen * 2),
    y: margen + Math.random() * (MAP_HEIGHT - margen * 2),
  };
}

for (let i = 0; i < canAgente; i++) {
  const pos = obt();
  listaEntidades.push(new agente(pos.x, pos.y));
}
for (let i = 0; i < canCar; i++) {
  const pos = obt();
  listaEntidades.push(new agente(pos.x, pos.y));
}

for (let i = 0; i < 50; i++) {
  const pos = obt();
  listaEntidades.push(new recurso(pos.x, pos.y, 2));
}

function generarPlantas() {
  const MIN_PLANTAS_SEGURIDAD = 12;
  const plantasActuales = listaEntidades.filter(e => e.viva && e instanceof recurso && e.tipo === 2).length;

  if (plantasActuales < MIN_PLANTAS_SEGURIDAD && Math.random() < 0.08) {
    const pos = obt();
    listaEntidades.push(new recurso(pos.x, pos.y, 2));
  }
}

function actualizarHUD() {
  let herbívoros = 0;
  let carnívoros = 0;
  let omnívoros = 0;

  for (let i = 0; i < listaEntidades.length; i++) {
    const e = listaEntidades[i];
    if (e.viva && e instanceof agente) {
      if (e.tipo >= 3 && e.tipo < 4) herbívoros++;
      else if (e.tipo >= 4 && e.tipo < 5) carnívoros++;
      else if (e.tipo >= 5 && e.tipo <= 6) omnívoros++;
    }
  }

  document.getElementById('numHerb').textContent = herbívoros;
  document.getElementById('numCarn').textContent = carnívoros;
  document.getElementById('numOmni').textContent = omnívoros;
}
const telemetria = new TelemetriaPoblacion('chartCanvas', 100);

function loop() {
  ctx.clearRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

  grid.dibujar(ctx);

  grid.clear();
  listaEntidades = listaEntidades.filter(entidad => entidad.viva);
  listaEntidades.forEach(entidad => grid.insert(entidad));

  for (let i = listaEntidades.length - 1; i >= 0; i--) {
    const criatura = listaEntidades[i];
    criatura.actualizar(ctx);
  }

  generarPlantas();
  actualizarHUD();
  telemetria.registrar(listaEntidades);
  actualizarInspector();
  requestAnimationFrame(loop);
}

let agenteSeleccionado = null;

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  
  const mouseX = (e.clientX - rect.left) * scaleX;
  const mouseY = (e.clientY - rect.top) * scaleY;

  let encontrado = false;

  for (let i = 0; i < listaEntidades.length; i++) {
    const ent = listaEntidades[i];
    if (ent instanceof agente && ent.viva) {
      const dist = Math.hypot(ent.x - mouseX, ent.y - mouseY);
      if (dist <= ent.radio + 6) {
        agenteSeleccionado = ent;
        encontrado = true;
        break;
      }
    }
  }

  if (!encontrado) {
    agenteSeleccionado = null;
  }
});

function valorAColor(valor) {
  const v = Math.max(-1, Math.min(1, valor));
  const intensidad = Math.floor(((v + 1) / 2) * 255);
  return `rgb(${intensidad}, ${intensidad}, ${intensidad})`;
}

function actualizarInspector() {
  const infoContainer = document.getElementById('inspector-datos');
  const brainCanvas = document.getElementById('brainCanvas');

  if (!agenteSeleccionado || !agenteSeleccionado.viva) {
    if (agenteSeleccionado && !agenteSeleccionado.viva) {
      infoContainer.innerHTML = `<span style="color: #e74c3c;">El agente seleccionado ha muerto.</span>`;
    } else {
      infoContainer.innerHTML = "Haz clic sobre una criatura en el simulador para inspeccionar sus especificaciones.";
    }
    brainCanvas.style.display = "none";
    agenteSeleccionado = null;
    return;
  }

  brainCanvas.style.display = "block";

  let dieta = "Herbívoro";
  if (agenteSeleccionado.tipo >= 4 && agenteSeleccionado.tipo < 5) dieta = "Carnívoro";
  else if (agenteSeleccionado.tipo >= 5 && agenteSeleccionado.tipo <= 6) dieta = "Omnívoro";

  infoContainer.innerHTML = `
    <strong>Dieta:</strong> ${dieta}<br>
      <strong>Energía:</strong> ${agenteSeleccionado.energia.toFixed(1)} / ${agenteSeleccionado.almacen.toFixed(1)}<br>
    <strong>Generación:</strong> ${agenteSeleccionado.gen}<br>
    <strong>Capa Oculta:</strong> ${agenteSeleccionado.numHidde} neuronas<br>
    <strong>ID Cepa:</strong> ${agenteSeleccionado.code.substring(0, 8)}...
    <strong>hijos:</strong> ${agenteSeleccionado.hijos}<br>
  `;

  // Renderizar Red Neuronal
  dibujarRedNeuronal(agenteSeleccionado, brainCanvas);
}

function dibujarRedNeuronal(agente, bCanvas) {
  const bCtx = bCanvas.getContext('2d');
  const w = bCanvas.width;
  const h = bCanvas.height;

  bCtx.clearRect(0, 0, w, h);

  const entradas = agente.lastEntradas || new Array(20).fill(0);
  const ocultas = agente.lastHidden || new Array(agente.numHidde).fill(0);
  const salidas = agente.lastOutput || [0, 0];

  const xInput = 35;
  const xHidden = w / 2;
  const xOutput = w - 35;

  const getPositions = (count) => {
    const padding = 12;
    const step = (h - padding * 2) / Math.max(1, count - 1);
    return Array.from({ length: count }, (_, i) => count === 1 ? h / 2 : padding + i * step);
  };

  const yInputs = getPositions(entradas.length);
  const yHidden = getPositions(ocultas.length);
  const yOutputs = getPositions(salidas.length);

  const { w1, w2 } = agente.brain;

  for (let i = 0; i < entradas.length; i++) {
    for (let j = 0; j < ocultas.length; j++) {
      const peso = w1[i][j];
      bCtx.beginPath();
      bCtx.moveTo(xInput, yInputs[i]);
      bCtx.lineTo(xHidden, yHidden[j]);
      bCtx.strokeStyle = peso >= 0 ? `rgba(46, 204, 113, ${Math.abs(peso) * 0.4})` : `rgba(231, 76, 60, ${Math.abs(peso) * 0.4})`;
      bCtx.lineWidth = Math.abs(peso) * 1.2;
      bCtx.stroke();
    }
  }

  for (let j = 0; j < ocultas.length; j++) {
    for (let k = 0; k < salidas.length; k++) {
      const peso = w2[j][k];
      bCtx.beginPath();
      bCtx.moveTo(xHidden, yHidden[j]);
      bCtx.lineTo(xOutput, yOutputs[k]);
      bCtx.strokeStyle = peso >= 0 ? `rgba(46, 204, 113, ${Math.abs(peso) * 0.5})` : `rgba(231, 76, 60, ${Math.abs(peso) * 0.5})`;
      bCtx.lineWidth = Math.abs(peso) * 1.5;
      bCtx.stroke();
    }
  }

  const dibujarNodos = (x, yArray, valores, radio) => {
    for (let i = 0; i < valores.length; i++) {
      bCtx.beginPath();
      bCtx.arc(x, yArray[i], radio, 0, Math.PI * 2);
      
      bCtx.fillStyle = valorAColor(valores[i]);
      bCtx.fill();
      
      bCtx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      bCtx.lineWidth = 1;
      bCtx.stroke();
    }
  };

  dibujarNodos(xInput, yInputs, entradas, 3.5);
  dibujarNodos(xHidden, yHidden, ocultas, 6);
  dibujarNodos(xOutput, yOutputs, salidas, 7.5);
}
if (agenteSeleccionado) {
  window.scrollTo({
    left: agenteSeleccionado.x - (window.innerWidth / 2),
    top: agenteSeleccionado.y - (window.innerHeight / 2),
    behavior: 'smooth'
  });
}


loop();
